<?php
/**
 * POST /api/farmer/products/update.php
 * Updates an existing crop/product owned by the authenticated farmer.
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

    $id = isset($body['id']) ? (int) $body['id'] : 0;
    if ($id <= 0) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Invalid product ID.'
        ], 422);
    }

    // Check ownership
    $checkStmt = $pdo->prepare("
        SELECT id, category_id, name, price, market_price, stock_quantity, unit, description, image_url 
        FROM products 
        WHERE id = :id AND farmer_id = :farmer_id 
        LIMIT 1
    ");
    $checkStmt->execute(['id' => $id, 'farmer_id' => $farmerId]);
    $existing = $checkStmt->fetch();

    if (!$existing) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Product not found or you do not have permission to modify it.'
        ], 404);
    }

    // Fields to update (fall back to existing values if not provided)
    $name = isset($body['name']) ? trim($body['name']) : $existing['name'];
    $price = isset($body['price']) ? (float) $body['price'] : (float) $existing['price'];
    $marketPrice = isset($body['marketPrice']) ? (float) $body['marketPrice'] : (float) $existing['market_price'];
    $stockQuantity = isset($body['stockQuantity']) ? (float) $body['stockQuantity'] : (float) $existing['stock_quantity'];
    $unit = isset($body['unit']) ? trim($body['unit']) : $existing['unit'];
    $description = isset($body['description']) ? trim($body['description']) : $existing['description'];
    $imageUrl = isset($body['image']) ? trim($body['image']) : (isset($body['imageUrl']) ? trim($body['imageUrl']) : $existing['image_url']);

    // Check if category changed
    $categoryId = (int) $existing['category_id'];
    if (isset($body['categoryId']) || isset($body['category'])) {
        $catInput = $body['categoryId'] ?? $body['category'];
        if (is_numeric($catInput)) {
            $catStmt = $pdo->prepare("SELECT id FROM categories WHERE id = :id LIMIT 1");
            $catStmt->execute(['id' => (int) $catInput]);
            if ($row = $catStmt->fetch()) {
                $categoryId = (int) $row['id'];
            }
        } else {
            $catStmt = $pdo->prepare("SELECT id FROM categories WHERE name = :name LIMIT 1");
            $catStmt->execute(['name' => trim($catInput)]);
            if ($row = $catStmt->fetch()) {
                $categoryId = (int) $row['id'];
            }
        }
    }

    if ($name === '') {
        sendJsonResponse([
            'success' => false,
            'message' => 'Product name cannot be empty.'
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

    $updateStmt = $pdo->prepare("
        UPDATE products SET
            category_id = :category_id,
            name = :name,
            price = :price,
            market_price = :market_price,
            stock_quantity = :stock_quantity,
            unit = :unit,
            description = :description,
            image_url = :image_url
        WHERE id = :id AND farmer_id = :farmer_id
    ");

    $updateStmt->execute([
        'category_id' => $categoryId,
        'name' => $name,
        'price' => $price,
        'market_price' => $marketPrice,
        'stock_quantity' => $stockQuantity,
        'unit' => $unit,
        'description' => $description ?: null,
        'image_url' => $imageUrl,
        'id' => $id,
        'farmer_id' => $farmerId
    ]);

    sendJsonResponse([
        'success' => true,
        'message' => 'Product updated successfully.',
        'data' => [
            'id' => $id,
            'name' => $name,
            'categoryId' => $categoryId,
            'price' => $price,
            'marketPrice' => $marketPrice,
            'stockQuantity' => $stockQuantity,
            'unit' => $unit,
            'stock' => $stockQuantity . ' ' . $unit,
            'isAvailable' => $stockQuantity > 0,
            'description' => $description,
            'image' => $imageUrl
        ]
    ], 200);

} catch (PDOException $e) {
    error_log("Error in farmer/products/update.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to update product.'
    ], 500);
}
