<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Read the JSON input
    $data = json_decode(file_get_contents("php://input"), true);

    // Check if id_categorie is set in the received data
    $idligne = isset($data['id_categorie']) ? $data['id_categorie'] : null;

    if ($idligne === null) {
        echo json_encode(array('error' => 'Missing id_categorie parameter.'));
        exit();
    }

    // Fetch souscategories based on id_grandcategorie
    $sql = $pdo->prepare('SELECT id_souscategorie, nom_categorie FROM souscategories WHERE id_grandcategorie = ?');
    $sql->execute([$idligne]);
    $response = $sql->fetchAll(PDO::FETCH_ASSOC);

    // Add the "action" key with a value of 0 to each row
    foreach ($response as &$row) {
        $row['action'] = 0;
    }

    // Encode and send the response
    echo json_encode($response);
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
} catch (Exception $e) {
    echo json_encode(array('error' => 'General error: ' . $e->getMessage()));
}
?>
