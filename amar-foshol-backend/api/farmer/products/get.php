<?php
/**
 * GET /api/farmer/products/get.php
 * Retrieves products owned by the currently authenticated farmer.
 */

require_once __DIR__ . '/../../../config/auth.php';

handleCors();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET') {
    sendJsonResponse([
        'success' => false,
        'message' => 'Method Not Allowed. Only GET requests are supported.'
    ], 405);
}

try {
    $pdo = getDbConnection();
    // Enforce farmer authentication via session
    $farmer = requireAuthenticatedRole('farmer', $pdo);
    $farmerId = (int) $farmer['id'];

    $search = isset($_GET['search']) ? trim($_GET['search']) : '';
    $category = isset($_GET['category']) ? trim($_GET['category']) : '';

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
            p.rating,
            p.description,
            p.image_url AS image,
            p.created_at
        FROM products p
        INNER JOIN categories c ON p.category_id = c.id
        WHERE p.farmer_id = :farmer_id
    ";

    $params = ['farmer_id' => $farmerId];

    if ($search !== '') {
        $sql .= " AND p.name LIKE :search";
        $escaped = addcslashes($search, '%_\\');
        $params['search'] = '%' . $escaped . '%';
    }

    if ($category !== '' && strtolower($category) !== 'all') {
        if (is_numeric($category)) {
            $sql .= " AND p.category_id = :cat_id";
            $params['cat_id'] = (int) $category;
        } else {
            $sql .= " AND c.name = :cat_name";
            $params['cat_name'] = $category;
        }
    }

    $sql .= " ORDER BY p.id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $products = $stmt->fetchAll();

    $formatted = array_map(function ($row) {
        $stockQty = (float) $row['stock_quantity'];
        return [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'categoryId' => (int) $row['category_id'],
            'category' => $row['category'],
            'categoryIcon' => $row['category_icon'],
            'price' => (float) $row['price'],
            'marketPrice' => (float) $row['marketPrice'],
            'stockQuantity' => $stockQty,
            'unit' => $row['unit'],
            'stock' => $row['stock'],
            'isAvailable' => $stockQty > 0,
            'rating' => (float) $row['rating'],
            'description' => $row['description'],
            'image' => $row['image'] ?: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
            'createdAt' => $row['created_at']
        ];
    }, $products);

    sendJsonResponse([
        'success' => true,
        'count' => count($formatted),
        'data' => $formatted
    ], 200);

} catch (PDOException $e) {
    error_log("Error in farmer/products/get.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to load farmer products.'
    ], 500);
}
