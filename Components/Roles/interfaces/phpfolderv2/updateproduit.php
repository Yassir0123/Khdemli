<?php
header("Content-Type: application/json");

try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Log received data for debugging
    error_log("Received data: " . json_encode($data));
    
    // Extract data with proper validation
    $id = isset($data['id_produit']) ? $data['id_produit'] : null;
    $qte = isset($data['quantiter_stock']) ? $data['quantiter_stock'] : 0;
    $tva = isset($data['tva']) ? $data['tva'] : 0;
    $idcat = isset($data['categorie']) ? $data['categorie'] : null;
    $lib = isset($data['libelle']) ? $data['libelle'] : '';
    $prix = isset($data['prix_ht']) ? $data['prix_ht'] : 0;
    $image = isset($data['image']) ? $data['image'] : '';
    $idfr = isset($data['id_fournisseur']) ? $data['id_fournisseur'] : null;
    $bc = isset($data['barcode']) ? $data['barcode'] : '';
    
    // New fields with proper validation
    $id_marque = isset($data['id_marque']) ? $data['id_marque'] : null;
    $id_gamme = isset($data['id_gamme']) ? $data['id_gamme'] : null;
    $id_packaging = isset($data['id_packaging']) ? $data['id_packaging'] : null;
    $prix_ttc = isset($data['prix_ttc']) ? $data['prix_ttc'] : 0;
    $prix_ttc_gros = isset($data['prix_ttc_gros']) ? $data['prix_ttc_gros'] : 0;
    $prix_ttc_demigros = isset($data['prix_ttc_demigros']) ? $data['prix_ttc_demigros'] : 0;
    $prix_ttc_detailler = isset($data['prix_ttc_detailler']) ? $data['prix_ttc_detailler'] : 0;
    $colisage = isset($data['colisage']) ? $data['colisage'] : 0;
    $contenance = isset($data['contenance']) ? $data['contenance'] : 0;

    if ($id != null) {
        $pdo->beginTransaction();

        // Get current stock quantity
        $sqlplus = $pdo->prepare('SELECT quantiter_og, quantiter_stock FROM produit WHERE id_produit = ?');
        $sqlplus->execute([$id]);
        $res = $sqlplus->fetchAll(PDO::FETCH_ASSOC);
        
        if (empty($res)) {
            throw new Exception("Product not found");
        }
        
        $quantiter_og = $res[0]['quantiter_og'];
        $quantiter_stock = $res[0]['quantiter_stock'];
        
        // Calculate quantity difference
        $quantityDifference = $qte - $quantiter_stock;

        // Update product with all fields
        if ($qte > $quantiter_stock) {
            $quantiter_og_change = $qte - $quantiter_stock;
            $sql = $pdo->prepare('UPDATE produit SET 
                libeller=?, 
                quantiter_stock=?, 
                prix_ht=?, 
                tva=?, 
                id_categorie=?, 
                image=?, 
                id_fournisseur=?, 
                barcode=?, 
                quantiter_og = quantiter_og + ?,
                id_marque=?,
                id_gamme=?,
                id_packaging=?,
                prix_ttc=?,
                prix_ttc_gros=?,
                prix_ttc_demigros=?,
                prix_ttc_detailler=?,
                colisage=?,
                contenance=?
                WHERE id_produit=?');
            $result = $sql->execute([
                $lib, $qte, $prix, $tva, $idcat, $image, $idfr, $bc, $quantiter_og_change,
                $id_marque, $id_gamme, $id_packaging, $prix_ttc, $prix_ttc_gros,
                $prix_ttc_demigros, $prix_ttc_detailler, $colisage, $contenance, $id
            ]);
        } else {
            $quantiter_og_change = $quantiter_stock - $qte;
            $sql = $pdo->prepare('UPDATE produit SET 
                libeller=?, 
                quantiter_stock=?, 
                prix_ht=?, 
                tva=?, 
                id_categorie=?, 
                image=?, 
                id_fournisseur=?, 
                barcode=?, 
                quantiter_og = quantiter_og - ?,
                id_marque=?,
                id_gamme=?,
                id_packaging=?,
                prix_ttc=?,
                prix_ttc_gros=?,
                prix_ttc_demigros=?,
                prix_ttc_detailler=?,
                colisage=?,
                contenance=?
                WHERE id_produit=?');
            $result = $sql->execute([
                $lib, $qte, $prix, $tva, $idcat, $image, $idfr, $bc, $quantiter_og_change,
                $id_marque, $id_gamme, $id_packaging, $prix_ttc, $prix_ttc_gros,
                $prix_ttc_demigros, $prix_ttc_detailler, $colisage, $contenance, $id
            ]);
        }

        // Update reception if exists for today
        if ($result) {
            $today = date('Y-m-d');
            $checkReception = $pdo->prepare('SELECT id_reception, quantiter FROM reception_produit WHERE id_produit = ? AND DATE(date_reception) = ?');
            $checkReception->execute([$id, $today]);
            $existingReception = $checkReception->fetch(PDO::FETCH_ASSOC);

            if ($existingReception) {
                // Update reception quantity
                $newReceptionQuantity = $existingReception['quantiter'] + $quantityDifference;
                if ($newReceptionQuantity > 0) {
                    $updateReception = $pdo->prepare('UPDATE reception_produit SET quantiter = ? WHERE id_reception = ?');
                    $updateReception->execute([$newReceptionQuantity, $existingReception['id_reception']]);
                } else {
                    // Delete reception if quantity becomes 0 or negative
                    $deleteReception = $pdo->prepare('DELETE FROM reception_produit WHERE id_reception = ?');
                    $deleteReception->execute([$existingReception['id_reception']]);
                }
            }

            $pdo->commit();
            echo json_encode(array('success' => true, 'message' => 'Product updated successfully'));
        } else {
            $pdo->rollBack();
            echo json_encode(array('success' => false, 'message' => 'Failed to update product'));
        }
    } else {
        echo json_encode(array('success' => false, 'message' => 'Invalid product ID'));
    }
} catch (Exception $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log("Error in updateproduit.php: " . $e->getMessage());
    echo json_encode(array('success' => false, 'message' => 'Database error: ' . $e->getMessage()));
}
?>
