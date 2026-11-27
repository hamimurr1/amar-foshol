<?php
/**
 * GET /api/buyer/orders/get.php
 * Fetches itemized order history for the currently authenticated buyer.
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
    // Enforce buyer authentication
    $buyer = requireAuthenticatedRole('buyer', $pdo);
    $buyerId = (int) $buyer['id'];

    $status = isset($_GET['status']) ? trim($_GET['status']) : '';

    // 1. Fetch master orders belonging to this buyer
    $orderSql = "
        SELECT 
            o.id,
            o.buyer_id,
            o.buyer_name,
            o.buyer_phone,
            o.district,
            o.delivery_address,
            o.total_price,
            o.status,
            o.payment_method,
            o.payment_status,
            o.created_at
        FROM orders o
        WHERE o.buyer_id = :buyer_id
    ";

    $params = ['buyer_id' => $buyerId];

    if ($status !== '' && strtolower($status) !== 'all') {
        $orderSql .= " AND o.status = :status";
        $params['status'] = $status;
    }

    $orderSql .= " ORDER BY o.id DESC";

    $orderStmt = $pdo->prepare($orderSql);
    $orderStmt->execute($params);
    $orders = $orderStmt->fetchAll();

    if (empty($orders)) {
        sendJsonResponse([
            'success' => true,
            'count' => 0,
            'data' => []
        ], 200);
    }

    $orderIds = array_column($orders, 'id');
    $placeholders = implode(',', array_fill(0, count($orderIds), '?'));

    // 2. Fetch all order_items for these orders with farmer and product details
    $itemsSql = "
        SELECT 
            oi.id AS item_id,
            oi.order_id,
            oi.product_id,
            oi.product_name,
            oi.unit_price,
            oi.quantity,
            oi.total_price,
            oi.unit,
            oi.status AS item_status,
            oi.created_at AS item_created_at,
            p.image_url AS product_image,
            f.id AS farmer_id,
            f.full_name AS farmer_name,
            f.district AS farmer_district,
            f.phone AS farmer_phone
        FROM order_items oi
        LEFT JOIN products p ON oi.product_id = p.id
        LEFT JOIN users f ON oi.farmer_id = f.id
        WHERE oi.order_id IN ($placeholders)
        ORDER BY oi.id ASC
    ";

    $itemsStmt = $pdo->prepare($itemsSql);
    $itemsStmt->execute($orderIds);
    $allItems = $itemsStmt->fetchAll();

    // Group items by order_id
    $itemsByOrder = [];
    foreach ($allItems as $it) {
        $oId = (int) $it['order_id'];
        if (!isset($itemsByOrder[$oId])) {
            $itemsByOrder[$oId] = [];
        }
        $itemsByOrder[$oId][] = [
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
    }

    $formatted = array_map(function ($row) use ($itemsByOrder) {
        $orderId = (int) $row['id'];
        $items = $itemsByOrder[$orderId] ?? [];
        $firstItem = $items[0] ?? null;

        return [
            'id' => $orderId,
            'orderNumber' => 'ORD-' . str_pad((string)$orderId, 6, '0', STR_PAD_LEFT),
            'buyerName' => $row['buyer_name'],
            'buyerPhone' => $row['buyer_phone'],
            'district' => $row['district'],
            'deliveryAddress' => $row['delivery_address'],
            'totalPrice' => (float) $row['total_price'],
            'status' => $row['status'],
            'paymentMethod' => $row['payment_method'] ?? 'cod',
            'paymentStatus' => $row['payment_status'] ?? 'unpaid',
            'createdAt' => $row['created_at'],
            'itemCount' => count($items),
            'items' => $items,
            // Convenience backwards-compatibility fields for single-item views
            'productName' => count($items) === 1 ? ($firstItem['productName'] ?? '') : (count($items) . ' items'),
            'productImage' => $firstItem['productImage'] ?? 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
            'farmerName' => $firstItem['farmerName'] ?? '',
            'farmerDistrict' => $firstItem['farmerDistrict'] ?? '',
            'farmerPhone' => $firstItem['farmerPhone'] ?? '',
            'quantity' => count($items) === 1 ? ($firstItem['quantity'] ?? 1) : count($items),
            'unit' => count($items) === 1 ? ($firstItem['unit'] ?? 'kg') : 'items'
        ];
    }, $orders);

    sendJsonResponse([
        'success' => true,
        'count' => count($formatted),
        'data' => $formatted
    ], 200);

} catch (PDOException $e) {
    error_log("Error in buyer/orders/get.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to load buyer orders.'
    ], 500);
}
