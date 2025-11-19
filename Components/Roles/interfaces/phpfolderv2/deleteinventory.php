<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $data = json_decode(file_get_contents("php://input"), true);

    if (isset($data['id_inventaire'])) {
        $id_inventaire = $data['id_inventaire'];
        
        // First, verify the record exists
        $check_sql = $pdo->prepare('
            SELECT COUNT(*) 
            FROM inventaire 
            WHERE id_inventaire = :id_inventaire
        ');
        
        $check_sql->execute([':id_inventaire' => $id_inventaire]);
        $exists = $check_sql->fetchColumn();

        if (!$exists) {
            throw new Exception('Inventory record not found');
        }

        // Delete the inventory record
        $sql = $pdo->prepare('
            DELETE FROM inventaire 
            WHERE id_inventaire = :id_inventaire
        ');
        
        $sql->execute([':id_inventaire' => $id_inventaire]);

        echo json_encode([
            'success' => true,
            'message' => 'Inventory deleted successfully',
            'id_deleted' => $id_inventaire
        ]);
    } else {
        throw new Exception('Missing inventory ID');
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