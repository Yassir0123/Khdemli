<?php

try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $id= $data['id'];
    $nomcat=$data['nomcat'];
    $image = $data['image'];
    $idcategorie= $data['id_grandcategorie'];
    if ($id!=null) {
        if($image!=null){
        $sql = $pdo->prepare('UPDATE midsouscarton set nom_carton=?,image=?,id_categorie=? where id_midsouscarton=?');
        $sql->execute([$nomcat,$image,$idcategorie,$id]);
        }
        else{
        $sql = $pdo->prepare('UPDATE midsouscarton set nom_carton=?,id_categorie=? where id_midsouscarton=?');
        $sql->execute([$nomcat,$idcategorie,$id]);
        }
        echo json_encode(array('data well modifed'));
    } else {
        echo json_encode(array('data not modified'));
    }
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>