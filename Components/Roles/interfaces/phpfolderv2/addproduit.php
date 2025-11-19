<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);

    if (isset($data['id_categorie'], $data['id_fournisseur'], $data['libeller'], $data['prix_ht'], $data['quantiter_stock'])) {
        $category = $data['id_categorie'];
        $idfr = $data['id_fournisseur'];
        $libeller = $data['libeller'];
        $image = $data['image'] ?? '';
        $tva = $data['tva'] ?? 0;
        $prix_ht = $data['prix_ht'];
        $quantiter = $data['quantiter_stock'];
        $bc = $data['barcode'] ?? '';
        $prix_ttc = $data['prix_ttc'] ?? 0;
        $prix_ttc_gros = $data['prix_ttc_gros'] ?? 0;
        $prix_ttc_demigros = $data['prix_ttc_demigros'] ?? 0;
        $prix_ttc_detailler = $data['prix_ttc_detailler'] ?? 0;
        $gamme = $data['id_gamme'] ?? null;
        $marque = $data['id_marque'] ?? null;
        $packaging = $data['id_packaging'] ?? null;
        $colisage = $data['colisage'] ?? 0;
        $contenance = $data['contenance'] ?? 0;

        // Check if a product with the same libeller already exists
        $sqlCheck = $pdo->prepare('SELECT * FROM produit WHERE libeller = ? LIMIT 1');
        $sqlCheck->execute([$libeller]);
        $existingProduct = $sqlCheck->fetch(PDO::FETCH_ASSOC);

        if ($existingProduct) {
            // Update the existing product
            $productId = $existingProduct['id_produit'];
            $sqlUpdate = $pdo->prepare('
                UPDATE produit SET 
                    quantiter_stock = quantiter_stock + ?,
                    prix_ht = ?,
                    id_categorie = ?,
                    tva = ?,
                    id_fournisseur = ?,
                    image = ?,
                    barcode = ?,
                    quantiter_og = quantiter_og + ?,
                    quantiter_first = quantiter_first + ?,
                    id_gamme = ?,
                    id_packaging = ?,
                    prix_ttc = ?,
                    prix_ttc_gros = ?,
                    prix_ttc_demigros = ?,
                    prix_ttc_detailler = ?,
                    colisage = ?,
                    contenance = ?,
                    id_marque = ?
                WHERE id_produit = ?
            ');
            $sqlUpdate->execute([
                $quantiter, $prix_ht, $category, $tva, $idfr, $image, $bc,
                $quantiter, $quantiter,
                $gamme, $packaging,
                $prix_ttc, $prix_ttc_gros, $prix_ttc_demigros, $prix_ttc_detailler,
                $colisage, $contenance, $marque,
                $productId
            ]);
        } else {
            // Insert new product
            $sql = $pdo->prepare('
                INSERT INTO produit 
                    (libeller, quantiter_stock, prix_ht, id_categorie, tva, id_fournisseur, image, barcode, 
                     quantiter_og, quantiter_first, id_gamme, id_packaging, prix_ttc, prix_ttc_gros, 
                     prix_ttc_demigros, prix_ttc_detailler, colisage, contenance, id_marque) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ');
            $sql->execute([
                $libeller, $quantiter, $prix_ht, $category, $tva, $idfr, $image, $bc,
                $quantiter, $quantiter,
                $gamme, $packaging,
                $prix_ttc, $prix_ttc_gros, $prix_ttc_demigros, $prix_ttc_detailler,
                $colisage, $contenance, $marque
            ]);

            // Get the new product ID
            $productId = $pdo->lastInsertId();
        }

        // Manage reception
        $today = date('Y-m-d');
        $checkReception = $pdo->prepare('SELECT * FROM reception_produit WHERE id_produit = ? AND DATE(date_reception) = ?');
        $checkReception->execute([$productId, $today]);

        if ($checkReception->rowCount() > 0) {
            $updateReception = $pdo->prepare('UPDATE reception_produit SET quantiter = quantiter + ? WHERE id_produit = ? AND DATE(date_reception) = ?');
            $updateReception->execute([$quantiter, $productId, $today]);
        } else {
            $insertReception = $pdo->prepare('INSERT INTO reception_produit (id_produit, quantiter, date_reception) VALUES (?, ?, ?)');
            $insertReception->execute([$productId, $quantiter, $today]);
        }

        echo json_encode(['success' => true, 'id' => $productId]);
    } else {
        echo json_encode(['error' => 'Missing required fields']);
    }
} catch (PDOException $e) {
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
?>
