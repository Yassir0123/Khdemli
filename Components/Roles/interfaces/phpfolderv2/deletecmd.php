<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    
    $idligne = $data['idcmdcount'];

    // Check if idcmd is provided and not null
    if ($idligne !== null) {
        // Retrieve all id_produit, quantiter, iscarton, and carton for the given id_commande
        $sql = $pdo->prepare('SELECT id_produit, quantiter, iscarton, carton FROM lignecommande WHERE id_commande = ?');
        $sql->execute([$idligne]);
        $rows = $sql->fetchAll(PDO::FETCH_ASSOC);

        if (!empty($rows)) {
            // Update quantiter_stock in the produit table
            foreach ($rows as $row) {
                if ($row['iscarton'] == 1) {
                    // If iscarton is 1, subtract carton * quantiter from quantiter_stock
                    $updateSql = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock + ? WHERE id_produit = ?');
                    $updateSql->execute([$row['quantiter'] * $row['carton'], $row['id_produit']]);
                } else {
                    // If iscarton is 0, proceed as usual
                    $updateSql = $pdo->prepare('UPDATE produit SET quantiter_stock = quantiter_stock + ? WHERE id_produit = ?');
                    $updateSql->execute([$row['quantiter'], $row['id_produit']]);
                }
            }

            // Now delete the records from lignecommande
            $deleteSql = $pdo->prepare('DELETE FROM lignecommande WHERE id_commande = ?');
            $deleteSql->execute([$idligne]);

            // Return a success message
            echo json_encode(array('message' => 'Data deleted successfully and stock updated'));
        } else {
            echo json_encode(array('error' => 'No rows found for the provided id_commande'));
        }
    } else {
        echo json_encode(array('error' => 'idligne is missing or null'));
    }
} catch (PDOException $e) {
    echo json_encode(array('error' => 'Database error: ' . $e->getMessage()));
}
?>
