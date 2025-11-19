<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $userid= $data['userId'];
    $vendeurid= $data['id_vendeur'];
    $clientid= $data['id_client'];
    $datevisite= $data['date_visite'];
    $telephone = $data['telephone'];
    $location = $data['localisation'];
    $sql = $pdo->prepare('INSERT INTO visite(id_commerciale,id_vendeur,id_client,date_visite,localisation,telephone) VALUES(?,?,?,?,?,?)');
    $sql->execute([$userid,$vendeurid,$clientid,$datevisite,$location,$telephone]);
    echo json_encode(array('message' => 'Data updated'));
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>
