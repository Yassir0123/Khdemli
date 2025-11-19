<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Fetch product data with demarque history
    $sql = $pdo->prepare('SELECT h.*, p.libeller, p.image, p.barcode, p.quantiter_stock
                         FROM historique_motif h 
                         JOIN produit p ON p.id_produit = h.id_produit 
                         ORDER BY h.date_modification DESC');
    $sql->execute();
    $response = $sql->fetchAll(PDO::FETCH_ASSOC);
    
    if(count($response) > 0) {
        // Encode and send the response
        echo json_encode(array('message'=>'gotdata','userData'=>$response));
    } else {
        echo json_encode(array('message'=>'nodata'));
    }

} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>
