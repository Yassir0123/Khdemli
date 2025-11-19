<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    
    $productId = $data['id_produit'];
    
    // Start transaction to ensure data consistency
    $pdo->beginTransaction();
    if($productId!=null){
    try {
        // Get current stock quantity before deletion
        $sqlGetStock = $pdo->prepare('SELECT quantiter_stock FROM produit WHERE id_produit = ?');
        $sqlGetStock->execute([$productId]);
        $stockResult = $sqlGetStock->fetch(PDO::FETCH_ASSOC);
        
        if (!$stockResult) {
            throw new Exception('Product not found');
        }
        
        $currentStock = $stockResult['quantiter_stock'];
        
        // Check reception table for today's entries ONLY
        $today = date('Y-m-d');
        $checkReception = $pdo->prepare('SELECT id_reception, quantiter FROM reception_produit 
                                       WHERE id_produit = ? AND DATE(date_reception) = ?');
        $checkReception->execute([$productId, $today]);
        $receptionResult = $checkReception->fetch(PDO::FETCH_ASSOC);
        
        if ($receptionResult) {
            // Only update/delete if we found a matching reception for today
            $receptionId = $receptionResult['id_reception'];
            if($receptionId!=null){
            
            // Update reception quantity
            $updateReception = $pdo->prepare('UPDATE reception_produit 
                                            SET quantiter = quantiter - ? 
                                            WHERE id_reception = ?');
            $updateReception->execute([$currentStock, $receptionId]);
            
            // Check updated quantity
            $checkQuantity = $pdo->prepare('SELECT quantiter FROM reception_produit WHERE id_reception = ?');
            $checkQuantity->execute([$receptionId]);
            $updatedQuantity = $checkQuantity->fetch(PDO::FETCH_ASSOC)['quantiter'];
            
            // Delete reception record if quantity is 0 or negative
            if ($updatedQuantity <= 0) {
                $deleteReception = $pdo->prepare('DELETE FROM reception_produit WHERE id_reception = ?');
                $deleteReception->execute([$receptionId]);
            }
        }
        
        // Delete the product
        $sql = $pdo->prepare('DELETE FROM produit WHERE id_produit = ?');
        $result = $sql->execute([$productId]);
        
        if (!$result) {
            throw new Exception('Failed to delete product');
        }
        
        $pdo->commit();
        echo json_encode(array('success' => true, 'message' => 'Product deleted successfully'));
    }
    } catch (Exception $e) {
        $pdo->rollBack();
        echo json_encode(array('success' => false, 'message' => 'Error: ' . $e->getMessage()));
        return;
    }
}
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>