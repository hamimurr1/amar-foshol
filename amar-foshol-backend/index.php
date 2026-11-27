<?php
/**
 * AmarFoshol Backend Entry Point & Health Check
 * Serves API service information, endpoint documentation, and database status.
 */

require_once __DIR__ . '/config/db.php';

// Enable CORS
handleCors();

// Check database status
$dbStatus = 'disconnected';
$dbMessage = 'Database connection could not be established.';
$totalProducts = 0;

try {
    $pdo = getDbConnection(true);
    // Test basic query
    $stmt = $pdo->query("SELECT COUNT(*) AS total_products FROM products");
    $totalProducts = (int) $stmt->fetchColumn();
    $dbStatus = 'connected';
    $dbMessage = "Successfully connected to MySQL database 'amar_foshol' ({$totalProducts} products registered).";
} catch (Throwable $e) {
    $dbStatus = 'disconnected';
    $dbMessage = 'MySQL server is not currently reachable. Please start Apache and MySQL in XAMPP.';
}

sendJsonResponse([
    'service' => 'AmarFoshol Agricultural Marketplace API',
    'version' => '1.0.0',
    'status' => 'online',
    'environment' => 'XAMPP / PHP ' . PHP_VERSION,
    'database' => [
        'status' => $dbStatus,
        'message' => $dbMessage,
        'total_products' => $totalProducts
    ],
    'endpoints' => [
        'categories' => [
            'method' => 'GET',
            'url' => '/api/categories/get.php',
            'description' => 'Retrieves all 9 agricultural crop categories.'
        ],
        'products' => [
            'method' => 'GET',
            'url' => '/api/products/get.php',
            'description' => 'Retrieves agricultural products with joined farmer and category data.',
            'query_parameters' => [
                'category' => 'Optional category name (e.g. Vegetables) or category ID (1-9). Default: All',
                'search' => 'Optional search query for crop name, farmer name, or district.',
                'sort' => 'Optional sort order: low (price ASC), high (price DESC), newest (default, ID DESC).'
            ]
        ]
    ]
], 200);
