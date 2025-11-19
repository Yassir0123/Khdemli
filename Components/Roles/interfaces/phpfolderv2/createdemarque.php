<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    
    $productId = $data['id_produit'];
    $dateModification = $data['date_modification'];
    $quantiterTakeoff = $data['quantiter_takeoff'];
    $motif = $data['motif'];
    $demCon = $data['dem_con'];
    $demInco = $data['dem_inco'];
    
    // Start transaction to ensure data consistency
    $pdo->beginTransaction();
    
    try {
        // Get current stock quantity
        $sqlGetStock = $pdo->prepare('SELECT quantiter_stock FROM produit WHERE id_produit = ?');
        $sqlGetStock->execute([$productId]);
        $stockResult = $sqlGetStock->fetch(PDO::FETCH_ASSOC);
        
        if (!$stockResult) {
            throw new Exception('Product not found');
        }
        
        $currentStock = $stockResult['quantiter_stock'];
        
        // Validate that we have enough stock
        if ($quantiterTakeoff > $currentStock) {
            throw new Exception('Cannot take off more than current stock');
        }
        
        $newqt = $currentStock - $quantiterTakeoff;
        
        // Update product stock
        #$updateStock = $pdo->prepare('UPDATE produit SET quantiter_stock = ? WHERE id_produit = ?');
        #$updateResult = $updateStock->execute([$newqt, $productId]);
        
        #if (!$updateResult) {
        #    throw new Exception('Failed to update product stock');
        #}
        
        // Insert into historique_motif table
        $insertHistorique = $pdo->prepare('INSERT INTO historique_motif (id_produit, date_modification, quantiter_left, motif, dem_con, dem_inco, quantiter_stock_left) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $insertResult = $insertHistorique->execute([$productId, $dateModification, $quantiterTakeoff, $motif, $demCon, $demInco, $newqt]);
        
        if (!$insertResult) {
            throw new Exception('Failed to insert demarque history');
        }
        
        $pdo->commit();
        echo json_encode(array('success' => true, 'message' => 'Demarque created successfully'));
        
    } catch (Exception $e) {
        $pdo->rollBack();
        echo json_encode(array('success' => false, 'message' => 'Error: ' . $e->getMessage()));
    }
    
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>
