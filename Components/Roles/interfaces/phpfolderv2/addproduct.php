<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    
    $idprod = $data['idprod'];
    $category = $data['category'];
    $libeller = $data['libeller'];
    $idcmd = $data['idcmd'];
    $tva = $data['tva'];
    $prix_ht = $data['prix_ht'];
    $quantiter = $data['quantiter'];
    $carton = $data['carton'];
    $iscarton = $data['iscarton'];
    
    if ($idcmd !== null) {
        $pdo->beginTransaction();
        
        try {
            // Get product ID based on libeller for tracking
            $sqlGetId = $pdo->prepare('SELECT id_produit FROM produit WHERE libeller = ? ORDER BY id_produit ASC LIMIT 1');
            $sqlGetId->execute([$libeller]);
            $productId = $sqlGetId->fetch(PDO::FETCH_ASSOC)['id_produit'];

            // Calculate quantity to deduct based on carton status
            if ($iscarton == 0) {
                $sql = $pdo->prepare('INSERT INTO lignecommande (id_commande, libeller, quantiter, prix, nom_categorie, tva, id_produit) VALUES (?, ?, ?, ?, ?, ?, ?)');
                $sql->execute([$idcmd, $libeller, $quantiter, $prix_ht, $category, $tva, $idprod]);
                $quantityToDeduct = $quantiter;
            } else {
                $sql = $pdo->prepare('INSERT INTO lignecommande (id_commande, libeller, quantiter, prix, nom_categorie, tva, id_produit, carton, iscarton) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
                $sql->execute([$idcmd, $libeller, $quantiter, $prix_ht, $category, $tva, $idprod, $carton, $iscarton]);
                $quantityToDeduct = $carton * $quantiter;
            }
            
            // Update product stock
            $sql = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock - ? WHERE id_produit = ?');
            $sql->execute([$quantityToDeduct, $idprod]);
            
            // Handle vente_produit table updates
            $today = date('Y-m-d');
            $checkVente = $pdo->prepare('SELECT id_vente, quantiter FROM vente_produit WHERE id_produit = ? AND DATE(date_vente) = ?');
            $checkVente->execute([$productId, $today]);
            $existingVente = $checkVente->fetch(PDO::FETCH_ASSOC);
            
            if ($existingVente) {
                // Update existing vente record
                $updateVente = $pdo->prepare('UPDATE vente_produit SET quantiter = quantiter + ? WHERE id_vente = ?');
                $updateVente->execute([$quantityToDeduct, $existingVente['id_vente']]);
            } else {
                // Create new vente record
                $insertVente = $pdo->prepare('INSERT INTO vente_produit (id_produit, quantiter, date_vente) VALUES (?, ?, NOW())');
                $insertVente->execute([$productId, $quantityToDeduct]);
            }

            // Handle reception_produit table updates
            $checkReception = $pdo->prepare('SELECT * FROM reception_produit WHERE id_produit = ? AND DATE(date_reception) = ?');
            $checkReception->execute([$productId, $today]);

            if ($checkReception->rowCount() > 0) {
                // Update existing reception - decrease quantity
                $updateReception = $pdo->prepare('UPDATE reception_produit SET quantiter = quantiter - ? WHERE id_produit = ? AND DATE(date_reception) = ?');
                $updateReception->execute([$quantityToDeduct, $productId, $today]);

                // Check if quantity reaches 0
                $checkQuantity = $pdo->prepare('SELECT quantiter FROM reception_produit WHERE id_produit = ? AND DATE(date_reception) = ?');
                $checkQuantity->execute([$productId, $today]);
                $currentQuantity = $checkQuantity->fetch(PDO::FETCH_ASSOC)['quantiter'];

                if ($currentQuantity <= 0) {
                    $deleteReception = $pdo->prepare('DELETE FROM reception_produit WHERE id_produit = ? AND DATE(date_reception) = ?');
                    $deleteReception->execute([$productId, $today]);
                }
            }
            
            $pdo->commit();
            echo json_encode(array('message' => 'Data inserted successfully'));
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }
    } else {
        echo json_encode(array('error' => 'idcmd is missing or null'));
    }
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>