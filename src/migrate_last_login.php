<?php
/**
 * Safe database migration: Add last_login column to users table if not already present.
 */
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';

try {
    $pdo = getDbConnection();
    
    // Check if last_login column exists in users
    $stmt = $pdo->query("SHOW COLUMNS FROM users LIKE 'last_login'");
    $col = $stmt->fetch();
    
    if (!$col) {
        $pdo->exec("ALTER TABLE users ADD COLUMN last_login TIMESTAMP NULL DEFAULT NULL AFTER profile_image");
        echo "SUCCESS: Added last_login column to users table.\n";
    } else {
        echo "INFO: last_login column already exists in users table.\n";
    }
    
    // Check if idx_user_phone exists in users
    $stmt = $pdo->query("SHOW INDEX FROM users WHERE Key_name = 'idx_user_phone'");
    $idx = $stmt->fetch();
    if (!$idx) {
        $pdo->exec("ALTER TABLE users ADD INDEX idx_user_phone (phone)");
        echo "SUCCESS: Added index idx_user_phone to users table.\n";
    } else {
        echo "INFO: idx_user_phone index already exists.\n";
    }

} catch (PDOException $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    exit(1);
}
