<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $userid= $data['id_visite'];
    $vendeurid= $data['id_vendeur'];
    $clientid= $data['id_client'];
    $datevisite= $data['date_visite'];
    $telephone = $data['telephone'];
    $location = $data['localisation'];
    $sql = $pdo->prepare('UPDATE visite set id_vendeur=?, id_client=?, date_visite=?,localisation=?,telephone=? WHERE id_visite = ?');
    $sql->execute([$vendeurid,$clientid,$datevisite,$location,$telephone,$userid]);
    echo json_encode(array('message' => 'Data updated'));
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>
