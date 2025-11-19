<?php

 
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $id= $data['idlignecommande'];
    $qte=$data['stock'];
    $carton = $data['carton'];
    $iscarton = $data['iscarton'];
    if ($id!=null) {
        if($carton == 0){
        $sql = $pdo->prepare('update lignecommandeachat set quantiter=? where id_lignecommandeachat=?');
        $sql->execute([$qte,$id]);
        }
        else{
            $sql = $pdo->prepare('update lignecommandeachat set quantiter=?,carton = ? where id_lignecommandeachat=?');
            $sql->execute([$qte,$carton,$id]);            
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