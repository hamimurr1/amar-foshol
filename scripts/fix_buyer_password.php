<?php
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';
$pdo = getDbConnection();
$hash = password_hash('Buyer@123', PASSWORD_BCRYPT);
$stmt = $pdo->prepare("UPDATE users SET password_hash = :hash WHERE email = 'buyer@amarfoshol.com'");
$stmt->execute(['hash' => $hash]);
echo "Updated buyer@amarfoshol.com password to Buyer@123 successfully!\n";
