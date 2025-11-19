<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $data = json_decode(file_get_contents("php://input"), true);
    $id = $data['id_produit'];
    $quantiter = $data['quantiter'];
    
    // Get current stock
    $sql = $pdo->prepare('SELECT * FROM produit where id_produit = ?');
    $sql->execute([$id]);
    $response = $sql->fetchAll(PDO::FETCH_ASSOC);
    $qtstock = $response[0]['quantiter_stock'];
    $ecart = $quantiter - $qtstock;
    
    // Set timezone and get current date
    date_default_timezone_set('UTC'); // or your preferred timezone
    $today = date('Y-m-d');
    
    $sql = $pdo->prepare('INSERT INTO inventaire(id_produit, quantiter, ecart, date_inventaire) VALUES(?, ?, ?, ?)');
    $sql->execute([$id, $quantiter,$ecart, $today]);
    
    echo json_encode(array('success' => true, 'message' => 'Inventory added successfully'));
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>   
