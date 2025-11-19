<?php
try {
    $pdo = new PDO("mysql:host=localhost;dbname=logicom;charset=utf8", 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $data = json_decode(file_get_contents("php://input"), true);
    $idligne = $data['id_produit'];
    
    // Comprehensive query with all necessary JOINs
    $sql = $pdo->prepare('
        SELECT 
            p.*,
            c.nom_categorie,
            f.nom_entreprise,
            m.nom_marque,
            g.nom_gamme,
            pk.nom_packaging
        FROM 
            produit p
        LEFT JOIN 
            categorie c ON p.id_categorie = c.id_categorie
        LEFT JOIN 
            fournisseur f ON p.id_fournisseur = f.id_fournisseur
        LEFT JOIN 
            marque m ON p.id_marque = m.id_marque
        LEFT JOIN 
            gamme g ON p.id_gamme = g.id_gamme
        LEFT JOIN 
            packaging pk ON p.id_packaging = pk.id_packaging
        WHERE 
            p.id_produit = ?
    ');
    
    $sql->execute([$idligne]);
    $response = $sql->fetchAll(PDO::FETCH_ASSOC);
    
    // Log the response for debugging (optional)
    error_log("Product data fetched: " . json_encode($response));
    
    // Encode and send the response
    echo json_encode($response);

} catch (PDOException $e) {
    // Log the error (optional)
    error_log("Database error: " . $e->getMessage());
    
    echo json_encode(array(
        'error' => 'Database error: ' . $e->getMessage(),
        'success' => false
    ));
}
?>