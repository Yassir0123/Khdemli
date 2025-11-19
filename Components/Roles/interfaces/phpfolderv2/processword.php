<?php
// processExcel.php
header('Content-Type: application/json');

require 'vendor/autoload.php';

use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Reader\Xls;
use PhpOffice\PhpSpreadsheet\Reader\Xlsx;

try {
    if (!isset($_FILES['file'])) {
        throw new Exception('No file uploaded');
    }

    $file = $_FILES['file'];
    $tempPath = $file['tmp_name'];
    $fileExtension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

    // Validate file extension
    if (!in_array($fileExtension, ['xls', 'xlsx'])) {
        throw new Exception('Invalid file format. Only .xls and .xlsx files are allowed.');
    }

    // Create the appropriate reader based on file extension
    if ($fileExtension === 'xlsx') {
        $reader = new \PhpOffice\PhpSpreadsheet\Reader\Xlsx();
    } else {
        $reader = new \PhpOffice\PhpSpreadsheet\Reader\Xls();
    }

    // Configure reader
    $reader->setReadDataOnly(true);
    
    // Load the spreadsheet
    $spreadsheet = $reader->load($tempPath);
    
    // Get the first worksheet
    $worksheet = $spreadsheet->getActiveSheet();
    
    // Get the highest row and column numbers
    $highestRow = $worksheet->getHighestRow();
    $highestColumn = $worksheet->getHighestColumn();
    
    // Convert headers to array
    $headerRow = $worksheet->rangeToArray('A1:' . $highestColumn . '1', null, true, false)[0];
    $headers = array_map('strtolower', array_map('trim', $headerRow));
    
    // Define required columns
    $requiredColumns = ['libeller', 'quantiter_stock', 'prix_ht', 'tva', 'id_categorie', 'id_fournisseur'];
    
    // Verify all required columns exist
    foreach ($requiredColumns as $required) {
        if (!in_array($required, $headers)) {
            throw new Exception("Missing required column: $required");
        }
    }

    // Get column indexes for each required field
    $columnIndexes = [];
    foreach ($headers as $index => $header) {
        $columnIndexes[$header] = $index;
    }

    // Process data rows
    $products = [];
    for ($row = 2; $row <= $highestRow; $row++) {
        $rowData = $worksheet->rangeToArray('A' . $row . ':' . $highestColumn . $row, null, true, false)[0];
        
        // Skip empty rows
        if (empty(array_filter($rowData))) {
            continue;
        }

        // Create product array with proper validation
        $product = [];
        $isValid = true;

        foreach ($requiredColumns as $field) {
            $value = trim($rowData[$columnIndexes[$field]]);
            
            // Validate required fields
            if ($value === '' || $value === null) {
                $isValid = false;
                break;
            }

            // Additional validation based on field type
            switch ($field) {
                case 'prix_ht':
                case 'tva':
                case 'quantiter_stock':
                    if (!is_numeric($value)) {
                        $isValid = false;
                        break 2;
                    }
                    $product[$field] = floatval($value);
                    break;
                case 'id_categorie':
                case 'id_fournisseur':
                    if (!is_numeric($value)) {
                        $isValid = false;
                        break 2;
                    }
                    $product[$field] = intval($value);
                    break;
                default:
                    $product[$field] = $value;
            }
        }

        // Add image field if it exists in headers
        if (isset($columnIndexes['image'])) {
            $product['image'] = trim($rowData[$columnIndexes['image']]) ?? '';
        } else {
            $product['image'] = '';
        }

        if ($isValid) {
            $products[] = $product;
        }
    }

    if (empty($products)) {
        throw new Exception('No valid products found in Excel file');
    }

    // Optional: Validate foreign keys
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    foreach ($products as $key => $product) {
        // Validate category exists
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM categorie WHERE id_categorie = ?");
        $stmt->execute([$product['id_categorie']]);
        if ($stmt->fetchColumn() == 0) {
            unset($products[$key]);
            continue;
        }

        // Validate supplier exists
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM fournisseur WHERE id_fournisseur = ?");
        $stmt->execute([$product['id_fournisseur']]);
        if ($stmt->fetchColumn() == 0) {
            unset($products[$key]);
            continue;
        }
    }

    if (empty($products)) {
        throw new Exception('No products with valid category and supplier IDs found');
    }

    echo json_encode([
        'success' => true,
        'products' => array_values($products), // Reset array keys
        'message' => 'Successfully processed ' . count($products) . ' products'
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>