<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $data = json_decode(file_get_contents("php://input"), true);

    if (isset($data['id_inventaire']) && isset($data['quantiter']) && isset($data['stock'])) {
        $id_inventaire = $data['id_inventaire'];
        $new_quantiter = $data['quantiter'];
        $stock = $data['stock'];
        
        // Calculate new ecart
        $ecart = $new_quantiter - $stock;
        
        // Update the inventory record
        $sql = $pdo->prepare('
            UPDATE inventaire 
            SET quantiter = :quantiter, 
                ecart = :ecart 
            WHERE id_inventaire = :id_inventaire
        ');
        
        $sql->execute([
            ':quantiter' => $new_quantiter,
            ':ecart' => $ecart,
            ':id_inventaire' => $id_inventaire
        ]);

        // Fetch the updated record to confirm changes
        $fetch_sql = $pdo->prepare('
            SELECT i.*, p.libeller, p.image, p.quantiter_stock
            FROM inventaire i
            JOIN produit p ON i.id_produit = p.id_produit
            WHERE i.id_inventaire = :id_inventaire
        ');
        
        $fetch_sql->execute([':id_inventaire' => $id_inventaire]);
        $updated_record = $fetch_sql->fetch(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => true,
            'message' => 'Inventory updated successfully',
            'data' => $updated_record
        ]);
    } else {
        throw new Exception('Missing required parameters');
    }
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}

$pdo = null;
?>