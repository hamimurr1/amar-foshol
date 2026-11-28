<?php
/**
 * GET /api/admin/products/get.php
 * Retrieves platform-wide products with farmer details, stock metrics, and categories.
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
    $admin = requireAuthenticatedRole('admin', $pdo);

    $search = trim($_GET['search'] ?? '');
    $category = trim($_GET['category'] ?? '');
    $stockStatus = trim($_GET['stock'] ?? '');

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
            p.rating,
            p.description,
            p.image_url AS image,
            p.created_at,
            u.id AS farmer_id,
            u.full_name AS farmer_name,
            u.district AS farmer_district,
            u.phone AS farmer_phone,
            u.is_verified AS farmer_verified
        FROM products p
        INNER JOIN categories c ON p.category_id = c.id
        INNER JOIN users u ON p.farmer_id = u.id
        WHERE 1 = 1
    ";

    $params = [];

    if ($search !== '') {
        $sql .= " AND (p.name LIKE :search OR u.full_name LIKE :search OR u.district LIKE :search)";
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

    if ($stockStatus === 'instock') {
        $sql .= " AND p.stock_quantity > 0";
    } elseif ($stockStatus === 'outofstock') {
        $sql .= " AND p.stock_quantity <= 0";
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
            'isAvailable' => $stockQty > 0,
            'rating' => (float) $row['rating'],
            'description' => $row['description'],
            'image' => $row['image'] ?: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
            'createdAt' => $row['created_at'],
            'farmer' => [
                'id' => (int) $row['farmer_id'],
                'name' => $row['farmer_name'],
                'district' => $row['farmer_district'],
                'phone' => $row['farmer_phone'],
                'isVerified' => (bool) $row['farmer_verified'],
            ]
        ];
    }, $products);

    sendJsonResponse([
        'success' => true,
        'count' => count($formatted),
        'data' => $formatted
    ], 200);

} catch (PDOException $e) {
    error_log("Error in admin/products/get.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to load platform products.'
    ], 500);
}
