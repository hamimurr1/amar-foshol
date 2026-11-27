<?php
/**
 * GET /api/orders/details.php
 * Fetches order details with role-based access control:
 * - Buyers can only inspect their own orders (all items visible).
 * - Farmers can only inspect orders containing their crops (only their own items visible).
 */

require_once __DIR__ . '/../../config/auth.php';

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
    $currentUser = getAuthenticatedUser($pdo);

    if (!$currentUser) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Authentication required to view order details.'
        ], 401);
    }

    $orderId = isset($_GET['id']) ? (int) $_GET['id'] : (isset($_GET['orderId']) ? (int) $_GET['orderId'] : 0);

    if ($orderId <= 0) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Valid order ID is required.'
        ], 422);
    }

    // 1. Fetch master order
    $orderStmt = $pdo->prepare("
        SELECT 
            id, buyer_id, buyer_name, buyer_phone, district, delivery_address,
            total_price, status, payment_method, payment_status, created_at
        FROM orders
        WHERE id = :id
        LIMIT 1
    ");
    $orderStmt->execute(['id' => $orderId]);
    $order = $orderStmt->fetch();

    if (!$order) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Order not found.'
        ], 404);
    }

    $userRole = $currentUser['role'];
    $userId = (int) $currentUser['id'];

    // 2. Fetch items with role-based filtering
    if ($userRole === 'buyer') {
        if ((int) $order['buyer_id'] !== $userId) {
            sendJsonResponse([
                'success' => false,
                'message' => 'Access denied. You can only view orders placed by your account.'
            ], 403);
        }

        $itemsStmt = $pdo->prepare("
            SELECT 
                oi.id AS item_id,
                oi.product_id,
                oi.product_name,
                oi.unit_price,
                oi.quantity,
                oi.total_price,
                oi.unit,
                oi.status AS item_status,
                p.image_url AS product_image,
                f.id AS farmer_id,
                f.full_name AS farmer_name,
                f.district AS farmer_district,
                f.phone AS farmer_phone
            FROM order_items oi
            LEFT JOIN products p ON oi.product_id = p.id
            LEFT JOIN users f ON oi.farmer_id = f.id
            WHERE oi.order_id = :order_id
            ORDER BY oi.id ASC
        ");
        $itemsStmt->execute(['order_id' => $orderId]);
        $items = $itemsStmt->fetchAll();

    } elseif ($userRole === 'farmer') {
        // Farmer only sees items that belong to them
        $itemsStmt = $pdo->prepare("
            SELECT 
                oi.id AS item_id,
                oi.product_id,
                oi.product_name,
                oi.unit_price,
                oi.quantity,
                oi.total_price,
                oi.unit,
                oi.status AS item_status,
                p.image_url AS product_image,
                f.id AS farmer_id,
                f.full_name AS farmer_name,
                f.district AS farmer_district,
                f.phone AS farmer_phone
            FROM order_items oi
            LEFT JOIN products p ON oi.product_id = p.id
            LEFT JOIN users f ON oi.farmer_id = f.id
            WHERE oi.order_id = :order_id AND oi.farmer_id = :farmer_id
            ORDER BY oi.id ASC
        ");
        $itemsStmt->execute([
            'order_id' => $orderId,
            'farmer_id' => $userId
        ]);
        $items = $itemsStmt->fetchAll();

        if (empty($items)) {
            sendJsonResponse([
                'success' => false,
                'message' => 'Access denied. This order does not contain any products from your farm.'
            ], 403);
        }

    } elseif ($userRole === 'admin') {
        // Admin sees all
        $itemsStmt = $pdo->prepare("
            SELECT 
                oi.id AS item_id,
                oi.product_id,
                oi.product_name,
                oi.unit_price,
                oi.quantity,
                oi.total_price,
                oi.unit,
                oi.status AS item_status,
                p.image_url AS product_image,
                f.id AS farmer_id,
                f.full_name AS farmer_name,
                f.district AS farmer_district,
                f.phone AS farmer_phone
            FROM order_items oi
            LEFT JOIN products p ON oi.product_id = p.id
            LEFT JOIN users f ON oi.farmer_id = f.id
            WHERE oi.order_id = :order_id
            ORDER BY oi.id ASC
        ");
        $itemsStmt->execute(['order_id' => $orderId]);
        $items = $itemsStmt->fetchAll();

    } else {
        sendJsonResponse([
            'success' => false,
            'message' => 'Unauthorized.'
        ], 403);
    }

    $formattedItems = array_map(function ($it) {
        return [
            'itemId' => (int) $it['item_id'],
            'productId' => (int) $it['product_id'],
            'productName' => $it['product_name'],
            'productImage' => $it['product_image'] ?: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
            'unit' => $it['unit'],
            'unitPrice' => (float) $it['unit_price'],
            'quantity' => (float) $it['quantity'],
            'totalPrice' => (float) $it['total_price'],
            'status' => $it['item_status'],
            'farmerId' => (int) $it['farmer_id'],
            'farmerName' => $it['farmer_name'] ?: 'Local Farmer',
            'farmerDistrict' => $it['farmer_district'] ?: 'Bangladesh',
            'farmerPhone' => $it['farmer_phone'] ?: ''
        ];
    }, $items);

    sendJsonResponse([
        'success' => true,
        'data' => [
            'id' => $orderId,
            'orderNumber' => 'ORD-' . str_pad((string)$orderId, 6, '0', STR_PAD_LEFT),
            'buyerName' => $order['buyer_name'],
            'buyerPhone' => $order['buyer_phone'],
            'district' => $order['district'],
            'deliveryAddress' => $order['delivery_address'],
            'totalAmount' => (float) $order['total_price'],
            'status' => $order['status'],
            'paymentMethod' => $order['payment_method'] ?? 'cod',
            'paymentStatus' => $order['payment_status'] ?? 'unpaid',
            'createdAt' => $order['created_at'],
            'items' => $formattedItems
        ]
    ], 200);

} catch (PDOException $e) {
    error_log("Error in orders/details.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to load order details.'
    ], 500);
}
