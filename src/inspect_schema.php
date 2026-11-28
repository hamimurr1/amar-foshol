<?php
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';
$pdo = getDbConnection();
echo "--- USERS COLUMNS ---\n";
$stmt = $pdo->query("DESCRIBE users");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo $row['Field'] . ' (' . $row['Type'] . ")\n";
}
echo "--- PRODUCTS COLUMNS ---\n";
$stmt = $pdo->query("DESCRIBE products");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo $row['Field'] . ' (' . $row['Type'] . ")\n";
}
