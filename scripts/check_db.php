<?php
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';
$pdo = getDbConnection();
echo "--- TABLES ---\n";
$tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
print_r($tables);

echo "--- USERS BY ROLE ---\n";
$users = $pdo->query('SELECT id, full_name, email, role, district, is_verified FROM users')->fetchAll();
print_r($users);
