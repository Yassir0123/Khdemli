<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    
    $idligne = $data['id'];
    $quantiter = $data['quantiter'];
    $idprod = $data['idprod'];
    $carton = $data['carton'];
    $iscarton = $data['iscarton'];

    if ($idligne !== null) {
        $pdo->beginTransaction();

        try {
            if ($iscarton == 0) {
                $sql = $pdo->prepare('DELETE FROM lignecommande WHERE id_lignecommande = ?');
                $sql->execute([$idligne]);
                $sql = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock + ? WHERE id_produit = ?');
                $sql->execute([$quantiter, $idprod]);
                $quantityToAdjust = $quantiter;
            } else {
                $sql = $pdo->prepare('DELETE FROM lignecommande WHERE id_lignecommande = ?');
                $sql->execute([$idligne]);
                $total = $carton * $quantiter;
                $sql = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock + ? WHERE id_produit = ?');
                $sql->execute([$total, $idprod]);
                $quantityToAdjust = $total;
            }

            // Check for existing vente entry today
            $today = date('Y-m-d');
            $checkVente = $pdo->prepare('SELECT id_vente, quantiter FROM vente_produit WHERE id_produit = ? AND DATE(date_vente) = ?');
            $checkVente->execute([$idprod, $today]);
            $existingVente = $checkVente->fetch(PDO::FETCH_ASSOC);

            if ($existingVente) {
                $newQuantity = $existingVente['quantiter'] - $quantityToAdjust;
                if ($newQuantity <= 0) {
                    $deleteVente = $pdo->prepare('DELETE FROM vente_produit WHERE id_vente = ?');
                    $deleteVente->execute([$existingVente['id_vente']]);
                } else {
                    $updateVente = $pdo->prepare('UPDATE vente_produit SET quantiter = ? WHERE id_vente = ?');
                    $updateVente->execute([$newQuantity, $existingVente['id_vente']]);
                }
            }

            $pdo->commit();
            echo json_encode(array('message' => 'Data deleted successfully'));
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }
    } else {
        echo json_encode(array('error' => 'idligne is missing or null'));
    }
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>