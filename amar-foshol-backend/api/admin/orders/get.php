<?php
/**
 * GET /api/admin/orders/get.php
 * Retrieves platform-wide customer orders and itemized fulfillment records for administration.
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
    $status = trim($_GET['status'] ?? '');

    $sql = "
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
            o.created_at,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
        FROM orders o
        WHERE 1 = 1
    ";

    $params = [];

    if ($search !== '') {
        $sql .= " AND (o.id = :search_id OR o.buyer_name LIKE :search_text OR o.buyer_phone LIKE :search_text OR o.district LIKE :search_text)";
        $params['search_id'] = is_numeric($search) ? (int) $search : 0;
        $escaped = addcslashes($search, '%_\\');
        $params['search_text'] = '%' . $escaped . '%';
    }

    if ($status !== '' && strtolower($status) !== 'all') {
        $sql .= " AND o.status = :status";
        $params['status'] = $status;
    }

    $sql .= " ORDER BY o.id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $orders = $stmt->fetchAll();

    // Fetch items for these orders
    $formatted = [];
    $itemQuery = $pdo->prepare("
        SELECT 
            oi.id,
            oi.order_id,
            oi.product_id,
            oi.product_name,
            oi.unit_price,
            oi.quantity,
            oi.total_price,
            oi.unit,
            oi.status,
            u.id AS farmer_id,
            u.full_name AS farmer_name,
            u.district AS farmer_district
        FROM order_items oi
        INNER JOIN users u ON oi.farmer_id = u.id
        WHERE oi.order_id = :order_id
    ");

    foreach ($orders as $row) {
        $orderId = (int) $row['id'];
        $itemQuery->execute(['order_id' => $orderId]);
        $items = $itemQuery->fetchAll();

        $formatted[] = [
            'id' => $orderId,
            'orderNumber' => 'ORD-' . str_pad((string)$orderId, 6, '0', STR_PAD_LEFT),
            'buyer' => [
                'id' => $row['buyer_id'] ? (int) $row['buyer_id'] : null,
                'name' => $row['buyer_name'],
                'phone' => $row['buyer_phone'],
                'district' => $row['district'],
                'address' => $row['delivery_address']
            ],
            'totalPrice' => (float) $row['total_price'],
            'status' => $row['status'],
            'paymentMethod' => $row['payment_method'],
            'paymentStatus' => $row['payment_status'],
            'itemCount' => (int) $row['item_count'],
            'createdAt' => $row['created_at'],
            'items' => array_map(function ($it) {
                return [
                    'id' => (int) $it['id'],
                    'productId' => (int) $it['product_id'],
                    'productName' => $it['product_name'],
                    'unitPrice' => (float) $it['unit_price'],
                    'quantity' => (float) $it['quantity'],
                    'totalPrice' => (float) $it['total_price'],
                    'unit' => $it['unit'],
                    'status' => $it['status'],
                    'farmer' => [
                        'id' => (int) $it['farmer_id'],
                        'name' => $it['farmer_name'],
                        'district' => $it['farmer_district']
                    ]
                ];
            }, $items)
        ];
    }

    sendJsonResponse([
        'success' => true,
        'count' => count($formatted),
        'data' => $formatted
    ], 200);

} catch (PDOException $e) {
    error_log("Error in admin/orders/get.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to load platform orders.'
    ], 500);
}
