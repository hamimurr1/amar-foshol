<?php
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';
$pdo = getDbConnection();

$order = $pdo->query("SELECT * FROM orders WHERE id = 44")->fetch(PDO::FETCH_ASSOC);
$items = $pdo->query("SELECT * FROM order_items WHERE order_id = 44")->fetchAll(PDO::FETCH_ASSOC);
$payment = $pdo->query("SELECT * FROM payments WHERE order_id = 44")->fetch(PDO::FETCH_ASSOC);

echo "=== VERIFICATION OF ORDER #44 PLACED VIA LIVE BROWSER ===\n\n";
echo "ORDER DETAILS:\n";
print_r($order);
echo "\nORDER ITEMS:\n";
print_r($items);
echo "\nPAYMENT RECORD:\n";
print_r($payment);
