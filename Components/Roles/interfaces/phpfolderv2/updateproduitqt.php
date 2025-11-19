<?php

try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $id= $data['id_produit'];
    $qte=$data['quantiter_stock'];
    

    if ($id!=null) {
        $sql = $pdo->prepare('UPDATE produit set quantiter_stock= quantiter_stock -?, quantiter_og = quantiter_og - ? where id_produit=?');
        $sql->execute([$qte,$qte,$id]);
       
        echo json_encode(array('data well modifed'));
    } else {
        echo json_encode(array('data not modified'));
    }

    // For now, just sending a success response
    

} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}





?>