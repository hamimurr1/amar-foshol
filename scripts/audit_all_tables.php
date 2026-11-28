<?php
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';

$pdo = getDbConnection();

echo "=== AMARFOSHOL DATABASE AUDIT ===" . PHP_EOL;
echo "Connected Database: " . $pdo->query("SELECT DATABASE()")->fetchColumn() . PHP_EOL;

$tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
foreach ($tables as $tbl) {
    $count = $pdo->query("SELECT COUNT(*) FROM `$tbl`")->fetchColumn();
    echo "\nTABLE: $tbl ($count rows)\n";
    $cols = $pdo->query("DESCRIBE `$tbl`")->fetchAll(PDO::FETCH_ASSOC);
    foreach ($cols as $c) {
        $null = $c['Null'] === 'YES' ? 'NULL' : 'NOT NULL';
        $key = $c['Key'] ? " [{$c['Key']}]" : '';
        $extra = $c['Extra'] ? " ({$c['Extra']})" : '';
        echo "  - {$c['Field']}: {$c['Type']} {$null}{$key}{$extra}\n";
    }
}
