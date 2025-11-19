<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Only POST requests are allowed']);
    exit;
}

$json = file_get_contents('php://input');
$data = json_decode($json, true);

if (!isset($data['image']) || empty($data['image'])) {
    echo json_encode(['success' => false, 'message' => 'No image data provided']);
    exit;
}

try {
    $ocr_url = 'https://api.ocr.space/parse/image';
    
    // Get a free API key from https://ocr.space/ocrapi
    // Replace with your actual API key
    $api_key = 'K85424461188957'; // Don't use the demo key in production
    
    // Prepare image data
    $image_data = $data['image'];
    
    // Remove data URL prefix if present
    if (strpos($image_data, 'data:image') === 0) {
        $image_data = preg_replace('/^data:image\/[^;]+;base64,/', '', $image_data);
    }
    
    // Validate base64
    if (!base64_decode($image_data, true)) {
        echo json_encode(['success' => false, 'message' => 'Invalid base64 image data']);
        exit;
    }
    
    // FIXED: Use string values for boolean parameters
    $post_data = [
        'apikey' => $api_key,
        'base64Image' => 'data:image/jpeg;base64,' . $image_data,
        'language' => 'eng',
        'isOverlayRequired' => 'false',  // Changed from false to 'false'
        'detectOrientation' => 'true',   // Changed from true to 'true'
        'scale' => 'true',               // Changed from true to 'true'
        'OCREngine' => '2',              // Use OCR Engine 2 for better accuracy
        'isTable' => 'false',            // Changed from false to 'false'
        'filetype' => 'jpg'
    ];
    
    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => $ocr_url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($post_data),
        CURLOPT_TIMEOUT => 60, // Increased timeout
        CURLOPT_CONNECTTIMEOUT => 30,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/x-www-form-urlencoded',
            'User-Agent: Mozilla/5.0 (compatible; OCR-Client/1.0)'
        ],
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 3
    ]);
    
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curl_error = curl_error($ch);
    curl_close($ch);
    
    // Handle cURL errors
    if ($response === false) {
        echo json_encode([
            'success' => false, 
            'message' => 'Network error: ' . $curl_error
        ]);
        exit;
    }
    
    // Handle HTTP errors
    if ($http_code !== 200) {
        $error_message = "OCR.Space API returned HTTP $http_code";
        if ($http_code === 401) {
            $error_message = "Invalid API key for OCR.Space";
        } elseif ($http_code === 429) {
            $error_message = "OCR.Space rate limit exceeded";
        } elseif ($http_code >= 500) {
            $error_message = "OCR.Space server error";
        }
        
        echo json_encode([
            'success' => false, 
            'message' => $error_message,
            'http_code' => $http_code,
            'response' => $response // Include response for debugging
        ]);
        exit;
    }
    
    $result = json_decode($response, true);
    
    // Handle JSON decode errors
    if (json_last_error() !== JSON_ERROR_NONE) {
        echo json_encode([
            'success' => false, 
            'message' => 'Invalid response from OCR.Space: ' . json_last_error_msg(),
            'raw_response' => substr($response, 0, 500) // First 500 chars for debugging
        ]);
        exit;
    }
    
    // Check for API errors
    if (isset($result['IsErroredOnProcessing']) && $result['IsErroredOnProcessing']) {
        $error_message = 'OCR processing failed';
        if (isset($result['ErrorMessage'])) {
            $error_message = is_array($result['ErrorMessage']) 
                ? implode(', ', $result['ErrorMessage']) 
                : $result['ErrorMessage'];
        }
        
        echo json_encode([
            'success' => false, 
            'message' => $error_message,
            'error_details' => $result['ErrorDetails'] ?? null
        ]);
        exit;
    }
    
    // Extract text from results
    if (isset($result['ParsedResults']) && is_array($result['ParsedResults']) && count($result['ParsedResults']) > 0) {
        $parsed_result = $result['ParsedResults'][0];
        
        if (isset($parsed_result['ParsedText'])) {
            $extracted_text = trim($parsed_result['ParsedText']);
            
            if (!empty($extracted_text)) {
                // Calculate confidence based on available data
                $confidence = 0;
                if (isset($parsed_result['TextOverlay']['HasOverlay'])) {
                    $confidence = $parsed_result['TextOverlay']['HasOverlay'] ? 85 : 70;
                }
                
                // Additional confidence indicators
                if (strlen($extracted_text) > 50) $confidence += 5;
                if (preg_match('/[A-Z]{2,}/', $extracted_text)) $confidence += 5;
                if (preg_match('/\$[0-9]/', $extracted_text)) $confidence += 5;
                
                echo json_encode([
                    'success' => true, 
                    'text' => $extracted_text,
                    'service' => 'OCR.Space',
                    'confidence' => min($confidence, 95), // Cap at 95%
                    'engine' => 'OCR Engine ' . ($post_data['OCREngine'] ?? '1'),
                    'processingTime' => $result['ProcessingTimeInMilliseconds'] ?? null,
                    'file_parse_exit_code' => $parsed_result['FileParseExitCode'] ?? null
                ]);
            } else {
                echo json_encode([
                    'success' => false, 
                    'message' => 'No text found in the image',
                    'exit_code' => $parsed_result['FileParseExitCode'] ?? null
                ]);
            }
        } else {
            echo json_encode([
                'success' => false, 
                'message' => 'ParsedText not found in response',
                'available_fields' => array_keys($parsed_result)
            ]);
        }
    } else {
        echo json_encode([
            'success' => false, 
            'message' => 'No ParsedResults found in response',
            'response_structure' => array_keys($result)
        ]);
    }
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false, 
        'message' => 'Server error: ' . $e->getMessage(),
        'file' => $e->getFile(),
        'line' => $e->getLine()
    ]);
}
?>
