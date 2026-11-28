<?php
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';

try {
    $pdo = getDbConnection();
    
    // Check current database name
    $currentDb = $pdo->query("SELECT DATABASE()")->fetchColumn();
    echo "CURRENT DATABASE: " . $currentDb . "\n";
    
    // Check all tables in current db
    echo "TABLES IN {$currentDb}:\n";
    $tables = $pdo->query("SHOW TABLES")->fetchAll(PDO::FETCH_COLUMN);
    foreach ($tables as $t) {
        echo " - " . $t . "\n";
    }
    
    // Check users count & last 5 users
    echo "\nUSERS TOTAL: " . $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn() . "\n";
    echo "RECENT USERS:\n";
    $recentUsers = $pdo->query("SELECT id, full_name, email, phone, role, is_verified, created_at FROM users ORDER BY id DESC LIMIT 5")->fetchAll();
    foreach ($recentUsers as $u) {
        echo " [ID {$u['id']}] {$u['full_name']} | {$u['email']} | {$u['phone']} | {$u['role']} | {$u['created_at']}\n";
    }
    
    // Check login_logs columns & count & last 5 logs
    echo "\nLOGIN_LOGS COLUMNS:\n";
    $cols = $pdo->query("DESCRIBE login_logs")->fetchAll();
    foreach ($cols as $c) {
        echo " - {$c['Field']} ({$c['Type']})\n";
    }
    
    echo "LOGIN_LOGS TOTAL: " . $pdo->query("SELECT COUNT(*) FROM login_logs")->fetchColumn() . "\n";
    echo "RECENT LOGIN LOGS:\n";
    $recentLogs = $pdo->query("SELECT * FROM login_logs ORDER BY id DESC LIMIT 5")->fetchAll();
    foreach ($recentLogs as $l) {
        print_r($l);
    }
    
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
