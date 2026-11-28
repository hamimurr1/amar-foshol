<?php
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';
$pdo = getDbConnection();
$stmt = $pdo->query("SELECT id, full_name, email, phone, role, password_hash FROM users WHERE role = 'buyer' LIMIT 15");
$buyers = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "Found " . count($buyers) . " buyers:\n";
foreach ($buyers as $b) {
    $match = password_verify('Buyer@123', $b['password_hash']) ? 'YES' : 'NO';
    $matchFarmer = password_verify('Farmer@123', $b['password_hash']) ? 'YES' : 'NO';
    echo "ID: {$b['id']}, Email: '{$b['email']}', Phone: '{$b['phone']}', Match Buyer@123: $match, Match Farmer@123: $matchFarmer\n";
}
