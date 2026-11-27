<?php
/**
 * GET /api/categories/get.php
 * Fetches all agricultural categories from the database.
 */

require_once __DIR__ . '/../../config/db.php';

// Enable CORS for frontend clients
handleCors();

// Verify HTTP method
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET') {
    sendJsonResponse([
        'success' => false,
        'message' => 'Method Not Allowed. Only GET requests are supported.'
    ], 405);
}

try {
    $pdo = getDbConnection();

    // Prepared statement to retrieve all agricultural categories
    $stmt = $pdo->prepare("
        SELECT 
            id,
            name,
            icon,
            description
        FROM categories
        ORDER BY id ASC
    ");

    $stmt->execute();
    $categories = $stmt->fetchAll();

    // Cast data types for consistency
    $formatted = array_map(function ($cat) {
        return [
            'id' => (int) $cat['id'],
            'name' => $cat['name'],
            'icon' => $cat['icon'],
            'description' => $cat['description']
        ];
    }, $categories);

    sendJsonResponse([
        'success' => true,
        'count' => count($formatted),
        'data' => $formatted
    ], 200);

} catch (PDOException $e) {
    error_log("Error in categories/get.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to retrieve categories from database.'
    ], 500);
}
