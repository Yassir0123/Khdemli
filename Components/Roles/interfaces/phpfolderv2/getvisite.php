<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $data = json_decode(file_get_contents("php://input"), true);
    $email = $data['email'];
    $id = $data['userId'];

    $emailParts = explode('@', $email);
    $domain = strtolower($emailParts[1]);

    $today = date('Y-m-d'); // Get today's date

    if ($domain == "vendeur.com") {
        $sql = $pdo->prepare('SELECT v.status, v.localisation, v.telephone, v.id_visite, v.id_commerciale, v.id_vendeur, v.id_client, v.date_visite, c.nom as client_nom, c.prenom as client_prenom, ve.nom as vendeur_nom, ve.prenom as vendeur_prenom 
                              FROM visite v, client c, vendeur ve 
                              WHERE v.id_vendeur = ? AND v.id_client = c.id_client AND v.id_vendeur = ve.id_vendeur AND DATE(v.date_visite) = ? 
                              ORDER BY v.date_visite DESC');
        $sql->execute([$id, $today]);
    } else {
        $sql = $pdo->prepare('SELECT v.status, v.localisation, v.telephone, v.id_visite, v.id_commerciale, v.id_vendeur, v.id_client, v.date_visite, c.nom as client_nom, c.prenom as client_prenom, ve.nom as vendeur_nom, ve.prenom as vendeur_prenom 
                              FROM visite v, client c, vendeur ve 
                              WHERE v.id_commerciale = ? AND v.id_client = c.id_client AND v.id_vendeur = ve.id_vendeur 
                              ORDER BY v.date_visite DESC');
        $sql->execute([$id]);
    }

    $response = $sql->fetchAll(PDO::FETCH_ASSOC);

    if (count($response) > 0) {
        echo json_encode(array('message' => 'got data', 'userData' => $response));
    } else {
        echo json_encode(array('message' => 'no data retrieved'));
    }

} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>