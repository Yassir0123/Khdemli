<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $data = json_decode(file_get_contents("php://input"), true);
    $id = $data['idlignecommande'];
    $qte = $data['stock'];
    $idprod = $data['idprod'];
    $carton = $data['carton'];
    $iscarton = $data['iscarton'];
    
    if ($id != null) {
        $pdo->beginTransaction();

        try {
            // Fetch the current quantity and carton
            $sqld = $pdo->prepare('SELECT quantiter, carton FROM lignecommande WHERE id_lignecommande = ?');
            $sqld->execute([$id]);
            $result = $sqld->fetch(PDO::FETCH_ASSOC);
            $qtold = $result['quantiter'];
            $cartonold = $result['carton'];
            
            if ($iscarton == 0) {
                $sql = $pdo->prepare('UPDATE lignecommande SET quantiter = ? WHERE id_lignecommande = ?');
                $sql->execute([$qte, $id]);
                
                if ($qte > $qtold) {
                    $qtnew = $qte - $qtold;
                    $sqlv = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock - ? WHERE id_produit = ?');
                    $sqlv->execute([$qtnew, $idprod]);
                    $stockChangeType = 'decrease';
                } else {
                    $qtnew = $qtold - $qte;
                    $sqlv = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock + ? WHERE id_produit = ?');
                    $sqlv->execute([$qtnew, $idprod]);
                    $stockChangeType = 'increase';
                }
            } else {
                $sql = $pdo->prepare('UPDATE lignecommande SET quantiter = ?, carton = ?, iscarton = ? WHERE id_lignecommande = ?');
                $sql->execute([$qte, $carton, $iscarton, $id]);
                
                $oldTotal = $qtold * $cartonold;
                $newTotal = $qte * $carton;
                
                if ($newTotal > $oldTotal) {
                    $qtnew = $newTotal - $oldTotal;
                    $sqlv = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock - ? WHERE id_produit = ?');
                    $sqlv->execute([$qtnew, $idprod]);
                    $stockChangeType = 'decrease';
                } else {
                    $qtnew = $oldTotal - $newTotal;
                    $sqlv = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock + ? WHERE id_produit = ?');
                    $sqlv->execute([$qtnew, $idprod]);
                    $stockChangeType = 'increase';
                }
            }

            // Check for existing vente entry today
            $today = date('Y-m-d');
            $checkVente = $pdo->prepare('SELECT id_vente, quantiter FROM vente_produit WHERE id_produit = ? AND DATE(date_vente) = ?');
            $checkVente->execute([$idprod, $today]);
            $existingVente = $checkVente->fetch(PDO::FETCH_ASSOC);

            if ($existingVente) {
                if ($stockChangeType === 'decrease') {
                    $updateVente = $pdo->prepare('UPDATE vente_produit SET quantiter = quantiter + ? WHERE id_vente = ?');
                    $updateVente->execute([$qtnew, $existingVente['id_vente']]);
                } else {
                    $updateVente = $pdo->prepare('UPDATE vente_produit SET quantiter = quantiter - ? WHERE id_vente = ?');
                    $updateVente->execute([$qtnew, $existingVente['id_vente']]);
                }
            }
            
            $pdo->commit();
            echo json_encode(array('message' => 'Data successfully modified'));
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }
    } else {
        echo json_encode(array('message' => 'Data not modified'));
    }
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>