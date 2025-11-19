<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    
    $quantiter=$data['quantiter'];
    $idsouscarton=$data['id_souscarton'];
    $idproduit=$data['id_produit'];
    $image = $data['image'];
    $bc = $data['barcode'];
    
   $sql=$pdo->prepare('INSERT INTO carton(id_souscarton,quantiter,id_produit,image,barcode) VALUES(?,?,?,?,?)');
   $sql1=$pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock + ?, quantiter_og = quantiter_og + ? WHERE id_produit = ?');
  $n= $sql->execute([$idsouscarton,$quantiter,$idproduit,$image,$bc]);
  $nn = $sql1->execute([$quantiter,$quantiter,$idproduit]);

} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>

