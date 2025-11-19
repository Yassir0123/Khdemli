<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $sql = $pdo->prepare('
        SELECT i.*, p.libeller, p.image, p.quantiter_stock, p.colisage
        FROM inventaire i 
        JOIN produit p ON i.id_produit = p.id_produit 
        ORDER BY i.date_inventaire DESC
    ');
    $sql->execute();
    $response = $sql->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode($response);
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}