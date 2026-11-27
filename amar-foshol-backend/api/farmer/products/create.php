<?php
/**
 * POST /api/farmer/products/create.php
 * Adds a new crop/product under the authenticated farmer's account.
 */

require_once __DIR__ . '/../../../config/auth.php';

handleCors();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'POST') {
    sendJsonResponse([
        'success' => false,
        'message' => 'Method Not Allowed. Only POST requests are supported.'
    ], 405);
}

try {
    $pdo = getDbConnection();
    // Enforce farmer authentication
    $farmer = requireAuthenticatedRole('farmer', $pdo);
    $farmerId = (int) $farmer['id'];

    $rawBody = file_get_contents('php://input');
    $body = json_decode($rawBody, true) ?: $_POST;

    $name = trim($body['name'] ?? '');
    $price = isset($body['price']) ? (float) $body['price'] : 0.0;
    $marketPrice = isset($body['marketPrice']) && (float) $body['marketPrice'] > 0
        ? (float) $body['marketPrice']
        : round($price * 1.25, 2);
    $stockQuantity = isset($body['stockQuantity']) ? (float) $body['stockQuantity'] : (isset($body['stock']) && is_numeric($body['stock']) ? (float) $body['stock'] : 50.0);
    $unit = trim($body['unit'] ?? 'kg') ?: 'kg';
    $description = trim($body['description'] ?? '');
    $imageUrl = trim($body['image'] ?? $body['imageUrl'] ?? $body['image_url'] ?? '');

    // Resolve category (can be category ID or category Name)
    $categoryInput = $body['categoryId'] ?? $body['category_id'] ?? $body['category'] ?? 1;
    $categoryId = 1;

    if (is_numeric($categoryInput)) {
        $catStmt = $pdo->prepare("SELECT id FROM categories WHERE id = :id LIMIT 1");
        $catStmt->execute(['id' => (int) $categoryInput]);
        $foundCat = $catStmt->fetch();
        if ($foundCat) {
            $categoryId = (int) $foundCat['id'];
        }
    } else {
        $catStmt = $pdo->prepare("SELECT id FROM categories WHERE name = :name LIMIT 1");
        $catStmt->execute(['name' => trim($categoryInput)]);
        $foundCat = $catStmt->fetch();
        if ($foundCat) {
            $categoryId = (int) $foundCat['id'];
        }
    }

    if ($name === '') {
        sendJsonResponse([
            'success' => false,
            'message' => 'Product name is required.'
        ], 422);
    }

    if ($price <= 0) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Price must be greater than zero.'
        ], 422);
    }

    if ($stockQuantity < 0) {
        $stockQuantity = 0.0;
    }

    $defaultImage = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80';
    if ($imageUrl === '') {
        $imageUrl = $defaultImage;
    }

    $stmt = $pdo->prepare("
        INSERT INTO products (
            farmer_id, category_id, name, price, market_price, stock_quantity, unit, rating, description, image_url, created_at
        ) VALUES (
            :farmer_id, :category_id, :name, :price, :market_price, :stock_quantity, :unit, 5.0, :description, :image_url, NOW()
        )
    ");

    $stmt->execute([
        'farmer_id' => $farmerId,
        'category_id' => $categoryId,
        'name' => $name,
        'price' => $price,
        'market_price' => $marketPrice,
        'stock_quantity' => $stockQuantity,
        'unit' => $unit,
        'description' => $description ?: null,
        'image_url' => $imageUrl
    ]);

    $newId = (int) $pdo->lastInsertId();

    sendJsonResponse([
        'success' => true,
        'message' => 'Product created successfully.',
        'data' => [
            'id' => $newId,
            'name' => $name,
            'categoryId' => $categoryId,
            'price' => $price,
            'marketPrice' => $marketPrice,
            'stockQuantity' => $stockQuantity,
            'unit' => $unit,
            'stock' => $stockQuantity . ' ' . $unit,
            'isAvailable' => $stockQuantity > 0,
            'rating' => 5.0,
            'description' => $description,
            'image' => $imageUrl
        ]
    ], 201);

} catch (PDOException $e) {
    error_log("Error in farmer/products/create.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to add product.'
    ], 500);
}
