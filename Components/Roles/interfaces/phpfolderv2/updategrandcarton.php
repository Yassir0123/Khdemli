<?php

 
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $id= $data['id'];
    $nomcat=$data['nomcat'];
    $image = $data['image'];
    $id_grandcategorie=$data['id_grandcategorie'];
    

    if ($id!=null) {
        if($image!=null){
        $sql = $pdo->prepare('UPDATE grandcarton set nom_carton=?,image=?,id_grandcategorie=? where id_grandcarton=?');
        $sql->execute([$nomcat,$image,$id_grandcategorie,$id]);
       }
       else{
        $sql = $pdo->prepare('UPDATE grandcarton set nom_carton=?,id_grandcategorie=? where id_grandcarton=?');
        $sql->execute([$nomcat,$id_grandcategorie,$id]);
       }
        echo json_encode(array('data well modifed'));
    } else {
        echo json_encode(array('data not modified'));
    }

    // For now, just sending a success response
    

} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}




?>