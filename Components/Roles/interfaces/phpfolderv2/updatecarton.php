<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $id= $data['id_carton'];
    $nomcat=$data['quantiter'];
    $bc = $data['barcode'];
    if ($id!=null) {
        if($bc!=null){
        $sql = $pdo->prepare('UPDATE carton set quantiter=?, barcode = ? where id_carton=?');
        $sql->execute([$nomcat,$bc,$id]);
        }
        else{
            $sql = $pdo->prepare('UPDATE carton set quantiter=?where id_carton=?');
            $sql->execute([$nomcat,$id]);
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