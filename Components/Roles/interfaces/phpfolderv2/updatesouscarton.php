<?php

try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $id= $data['id'];
    $nomcat=$data['nomcat'];
    $image = $data['image'];
    $idproduit = $data['id_produit'];
    if ($id!=null) {
        if($image!=null){
        $sql = $pdo->prepare('UPDATE souscarton set nom_carton=?,image=?,id_produit = ? where id_souscarton=?');
        $sql->execute([$nomcat,$image,$idproduit,$id]);
        }
        else{
        $sql = $pdo->prepare('UPDATE souscarton set nom_carton=?,id_produit = ? where id_souscarton=?');
        $sql->execute([$nomcat,$idproduit,$id]);            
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