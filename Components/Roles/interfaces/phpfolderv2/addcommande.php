<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Decode incoming JSON data
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Extract data from the request
    $idcom = $data['id_commerciale'];
    $idvend = $data['id_vendeur'];
    $idclient = $data['id_client'];
    $idcmd = $data['idcmdcount'];
    $montant = $data['montanttotale'];
    $date = $data['date_livraison'];
    $nom = $data['nom'];
    $prenom = $data['prenom'];
    $localisation = $data['localisation'];
    
    // Check if command already exists
    $checkSql = $pdo->prepare('SELECT COUNT(*) FROM commande2 WHERE id_commande = ?');
    
    $checkSql->execute([$idcmd]);
    $exists = $checkSql->fetchColumn();
    
    if ($exists > 0) {
        // Command already exists
        echo json_encode(array(
            'status' => 'error',
            'message' => 'Command already validated'
        ));
    } else {
        // Insert new command
        $insertSql = $pdo->prepare('INSERT INTO commande2 (
            id_commande, 
            id_vendeur, 
            id_client, 
            id_commerciale, 
            montant_totale, 
            date_livraison, 
            localisation,
            nom_client,
            prenom_client
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
        
        $insertSql->execute([
            $idcmd, 
            $idvend, 
            $idclient, 
            $idcom, 
            $montant, 
            $date, 
            $localisation,
            $nom,
            $prenom
        ]);
        
        echo json_encode(array(
            'status' => 'success',
            'message' => 'Data inserted successfully',
            'exist' => $exists
        ));
    }
} catch (PDOException $e) {
    echo json_encode(array(
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ));
}
?>