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
    $temp_dir = __DIR__ . '/temp';
    if (!file_exists($temp_dir)) {
        mkdir($temp_dir, 0755, true);
    }
    
    $image_file = $temp_dir . '/check_' . uniqid() . '.jpg';
    $output_file = $temp_dir . '/output_' . uniqid();
    
    $image_data = base64_decode($data['image']);
    file_put_contents($image_file, $image_data);
    
    // Enhanced Tesseract command with better options for check reading
    $command = "tesseract '$image_file' '$output_file' -l eng --psm 6 --oem 3";
    exec($command, $output, $return_var);
    
    if ($return_var !== 0) {
        // Clean up and try with different PSM
        if (file_exists($image_file)) unlink($image_file);
        
        echo json_encode([
            'success' => false, 
            'message' => 'Tesseract OCR failed. Please ensure Tesseract is installed on the server.'
        ]);
        exit;
    }
    
    $extracted_text = file_get_contents($output_file . '.txt');
    
    // Clean up temporary files
    if (file_exists($image_file)) unlink($image_file);
    if (file_exists($output_file . '.txt')) unlink($output_file . '.txt');
    
    if ($extracted_text && trim($extracted_text)) {
        echo json_encode([
            'success' => true, 
            'text' => trim($extracted_text),
            'service' => 'Tesseract'
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'No text found in the image']);
    }
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false, 
        'message' => 'Server error: ' . $e->getMessage()
    ]);
}
?>
