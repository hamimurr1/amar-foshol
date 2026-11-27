<?php
/**
 * GET /api/farmer/orders/get.php
 * Fetches order items placed for the authenticated farmer's products.
 * Strictly isolates items so a farmer never accesses another farmer's products or financial data.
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
    // Enforce farmer authentication
    $farmer = requireAuthenticatedRole('farmer', $pdo);
    $farmerId = (int) $farmer['id'];

    $status = isset($_GET['status']) ? trim($_GET['status']) : '';

    $sql = "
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
            o.buyer_id,
            o.buyer_name,
            o.buyer_phone,
            o.district,
            o.delivery_address,
            o.status AS order_status,
            o.payment_method,
            o.payment_status,
            o.created_at AS order_created_at
        FROM order_items oi
        INNER JOIN orders o ON oi.order_id = o.id
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE oi.farmer_id = :farmer_id
    ";

    $params = ['farmer_id' => $farmerId];

    if ($status !== '' && strtolower($status) !== 'all') {
        $sql .= " AND oi.status = :status";
        $params['status'] = $status;
    }

    $sql .= " ORDER BY oi.id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $formatted = array_map(function ($row) {
        $orderId = (int) $row['order_id'];
        $itemId = (int) $row['item_id'];

        return [
            // Both id & itemId provided for seamless backwards compatibility
            'id' => $itemId,
            'itemId' => $itemId,
            'orderId' => $orderId,
            'orderNumber' => 'ORD-' . str_pad((string)$orderId, 6, '0', STR_PAD_LEFT),
            'buyerId' => $row['buyer_id'] ? (int) $row['buyer_id'] : null,
            'buyerName' => $row['buyer_name'],
            'buyerPhone' => $row['buyer_phone'],
            'district' => $row['district'],
            'deliveryAddress' => $row['delivery_address'],
            'productId' => (int) $row['product_id'],
            'productName' => $row['product_name'],
            'productImage' => $row['product_image'] ?: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
            'unit' => $row['unit'],
            'unitPrice' => (float) $row['unit_price'],
            'quantity' => (float) $row['quantity'],
            'totalPrice' => (float) $row['total_price'],
            'status' => $row['item_status'],
            'orderStatus' => $row['order_status'],
            'paymentMethod' => $row['payment_method'] ?? 'cod',
            'paymentStatus' => $row['payment_status'] ?? 'unpaid',
            'createdAt' => $row['order_created_at'] ?: $row['item_created_at']
        ];
    }, $rows);

    sendJsonResponse([
        'success' => true,
        'count' => count($formatted),
        'data' => $formatted
    ], 200);

} catch (PDOException $e) {
    error_log("Error in farmer/orders/get.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to load farmer orders.'
    ], 500);
}
