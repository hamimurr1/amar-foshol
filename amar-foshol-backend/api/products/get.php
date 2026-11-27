<?php
/**
 * GET /api/products/get.php
 * Fetches agricultural products with joined farmer and category information.
 * Supports filtering by category, searching by crop/farmer/district, and sorting by price/date.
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

    // Query parameters
    $categoryParam = isset($_GET['category']) ? trim($_GET['category']) : '';
    $searchParam = isset($_GET['search']) ? trim($_GET['search']) : '';
    $sortParam = isset($_GET['sort']) ? trim($_GET['sort']) : 'default';

    // Base SQL query joining products with categories and farmer accounts
    $sql = "
        SELECT 
            p.id,
            p.name,
            c.id AS category_id,
            c.name AS category,
            c.icon AS category_icon,
            p.price,
            p.market_price AS marketPrice,
            p.stock_quantity,
            p.unit,
            CONCAT(
                TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM p.stock_quantity)),
                ' ',
                p.unit
            ) AS stock,
            u.id AS farmer_id,
            u.full_name AS farmer,
            u.district AS location,
            u.is_verified AS isVerified,
            p.rating,
            p.description,
            p.image_url AS image,
            p.created_at
        FROM products p
        INNER JOIN categories c ON p.category_id = c.id
        INNER JOIN users u ON p.farmer_id = u.id
        WHERE 1 = 1
    ";

    $params = [];

    // Optional category filter (supports category name like 'Vegetables' or ID like '1')
    if ($categoryParam !== '' && strtolower($categoryParam) !== 'all') {
        if (is_numeric($categoryParam)) {
            $sql .= " AND (p.category_id = :cat_id)";
            $params['cat_id'] = (int) $categoryParam;
        } else {
            $sql .= " AND (c.name = :cat_name)";
            $params['cat_name'] = $categoryParam;
        }
    }

    // Optional search across crop name, farmer name, and district location
    // Escape SQL LIKE wildcards (%, _, \) to prevent wildcard injection
    if ($searchParam !== '') {
        $sql .= " AND (
            p.name LIKE :search_name 
            OR u.full_name LIKE :search_farmer 
            OR u.district LIKE :search_location
        )";
        $escapedSearch = addcslashes($searchParam, '%_\\');
        $searchTerm = '%' . $escapedSearch . '%';
        $params['search_name'] = $searchTerm;
        $params['search_farmer'] = $searchTerm;
        $params['search_location'] = $searchTerm;
    }

    // Secure sorting whitelist
    switch ($sortParam) {
        case 'low':
            $sql .= " ORDER BY p.price ASC, p.id DESC";
            break;
        case 'high':
            $sql .= " ORDER BY p.price DESC, p.id DESC";
            break;
        case 'newest':
        case 'default':
        default:
            $sql .= " ORDER BY p.id DESC";
            break;
    }

    // Execute prepared statement
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    // Format and typecast returned fields for full compatibility with React frontend
    $products = array_map(function ($row) {
        return [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'category' => $row['category'],
            'categoryId' => (int) $row['category_id'],
            'categoryIcon' => $row['category_icon'],
            'price' => (float) $row['price'],
            'marketPrice' => (float) $row['marketPrice'],
            'stockQuantity' => (float) $row['stock_quantity'],
            'unit' => $row['unit'],
            'stock' => $row['stock'],
            'farmer' => $row['farmer'],
            'farmerId' => (int) $row['farmer_id'],
            'location' => $row['location'],
            'isVerified' => (bool) $row['isVerified'],
            'rating' => (float) $row['rating'],
            'description' => $row['description'],
            'image' => $row['image'],
            'createdAt' => $row['created_at']
        ];
    }, $rows);

    sendJsonResponse([
        'success' => true,
        'count' => count($products),
        'filters' => [
            'category' => $categoryParam !== '' ? $categoryParam : 'All',
            'search' => $searchParam,
            'sort' => $sortParam
        ],
        'data' => $products
    ], 200);

} catch (PDOException $e) {
    error_log("Error in products/get.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to retrieve products from database.'
    ], 500);
}
