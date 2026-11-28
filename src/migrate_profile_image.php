<?php
/**
 * Database migration to add profile_image column to users table if not exists.
 */
require_once __DIR__ . '/../amar-foshol-backend/config/db.php';

try {
    $pdo = getDbConnection();
    
    // Check if column already exists
    $stmt = $pdo->query("SHOW COLUMNS FROM users LIKE 'profile_image'");
    $col = $stmt->fetch();
    
    if (!$col) {
        $pdo->exec("ALTER TABLE users ADD COLUMN profile_image VARCHAR(255) NULL AFTER district");
        echo "SUCCESS: Added profile_image column to users table.\n";
    } else {
        echo "INFO: profile_image column already exists in users table.\n";
    }
} catch (PDOException $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    exit(1);
}
