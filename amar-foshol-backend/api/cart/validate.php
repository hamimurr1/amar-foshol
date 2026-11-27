<?php
/**
 * POST /api/cart/validate.php
 * Validates cart items against current database inventory, live prices, and availability.
 */

require_once __DIR__ . '/../../config/auth.php';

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

    $rawBody = file_get_contents('php://input');
    $body = json_decode($rawBody, true) ?: $_POST;

    $rawItems = $body['items'] ?? [];
    if (!is_array($rawItems)) {
        $rawItems = [];
    }

    $productIds = [];
    foreach ($rawItems as $it) {
        $pId = (int) ($it['productId'] ?? $it['product_id'] ?? 0);
        if ($pId > 0) {
            $productIds[] = $pId;
        }
    }

    if (empty($productIds)) {
        sendJsonResponse([
            'success' => true,
            'data' => [
                'items' => [],
                'subtotal' => 0.0,
                'total' => 0.0,
                'isValid' => true
            ]
        ], 200);
    }

    $uniqueIds = array_unique($productIds);
    $placeholders = implode(',', array_fill(0, count($uniqueIds), '?'));

    $stmt = $pdo->prepare("
        SELECT 
            p.id, p.name, p.price, p.market_price, p.stock_quantity, p.unit, p.image_url,
            u.id AS farmer_id, u.full_name AS farmer_name, u.district AS farmer_district
        FROM products p
        INNER JOIN users u ON p.farmer_id = u.id
        WHERE p.id IN ($placeholders)
    ");
    $stmt->execute(array_values($uniqueIds));
    $dbProducts = $stmt->fetchAll();

    $productsById = [];
    foreach ($dbProducts as $p) {
        $productsById[(int) $p['id']] = $p;
    }

    $validatedItems = [];
    $subtotal = 0.0;
    $allValid = true;

    foreach ($rawItems as $it) {
        $pId = (int) ($it['productId'] ?? $it['product_id'] ?? 0);
        $qty = (float) ($it['quantity'] ?? 1);

        if (!isset($productsById[$pId])) {
            $validatedItems[] = [
                'productId' => $pId,
                'exists' => false,
                'errorMessage' => 'Product is no longer available in catalog.'
            ];
            $allValid = false;
            continue;
        }

        $prod = $productsById[$pId];
        $currentStock = (float) $prod['stock_quantity'];
        $unitPrice = (float) $prod['price'];
        $exceedsStock = $qty > $currentStock;
        $isOutOfStock = $currentStock <= 0;

        if ($exceedsStock || $isOutOfStock) {
            $allValid = false;
        }

        $itemTotal = round($unitPrice * $qty, 2);
        $subtotal = round($subtotal + $itemTotal, 2);

        $validatedItems[] = [
            'productId' => $pId,
            'name' => $prod['name'],
            'image' => $prod['image_url'] ?: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
            'unit' => $prod['unit'],
            'price' => $unitPrice,
            'marketPrice' => (float) $prod['market_price'],
            'quantity' => $qty,
            'stockQuantity' => $currentStock,
            'itemTotal' => $itemTotal,
            'isOutOfStock' => $isOutOfStock,
            'exceedsStock' => $exceedsStock,
            'farmer' => [
                'id' => (int) $prod['farmer_id'],
                'name' => $prod['farmer_name'],
                'district' => $prod['farmer_district']
            ],
            'exists' => true
        ];
    }

    sendJsonResponse([
        'success' => true,
        'data' => [
            'items' => $validatedItems,
            'subtotal' => $subtotal,
            'total' => $subtotal,
            'isValid' => $allValid
        ]
    ], 200);

} catch (PDOException $e) {
    error_log("Error in cart/validate.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Cart validation failed.'
    ], 500);
}
