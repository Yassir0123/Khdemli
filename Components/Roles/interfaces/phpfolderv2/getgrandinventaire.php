<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $userid=$data['userid'];
    $sql = $pdo->prepare('
        SELECT * FROM grandinventaire where id_receptionist = ? ORDER BY date_creation DESC 
    ');
    $sql->execute([$userid]);
    $response = $sql->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode($response);
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}