<?php
/**
 * POST /api/buyer/orders/cancel.php
 * Allows a buyer to cancel their own pending order and restores product inventory.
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
    // Enforce buyer authentication
    $buyer = requireAuthenticatedRole('buyer', $pdo);
    $buyerId = (int) $buyer['id'];

    $rawBody = file_get_contents('php://input');
    $body = json_decode($rawBody, true) ?: $_POST;

    $orderId = isset($body['orderId']) ? (int) $body['orderId'] : (isset($body['id']) ? (int) $body['id'] : 0);

    if ($orderId <= 0) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Invalid order ID provided.'
        ], 422);
    }

    // Verify ownership and pending status
    $stmt = $pdo->prepare("
        SELECT id, status
        FROM orders
        WHERE id = :id AND buyer_id = :buyer_id
        LIMIT 1
    ");
    $stmt->execute(['id' => $orderId, 'buyer_id' => $buyerId]);
    $order = $stmt->fetch();

    if (!$order) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Order not found or you do not have permission to modify it.'
        ], 404);
    }

    if ($order['status'] !== 'pending') {
        sendJsonResponse([
            'success' => false,
            'message' => "Order cannot be cancelled because it is already {$order['status']}."
        ], 422);
    }

    $pdo->beginTransaction();

    // 1. Mark order as cancelled
    $pdo->prepare("UPDATE orders SET status = 'cancelled' WHERE id = :id AND buyer_id = :buyer_id")
        ->execute(['id' => $orderId, 'buyer_id' => $buyerId]);

    // 2. Fetch items to restore stock
    $itemsStmt = $pdo->prepare("
        SELECT product_id, quantity, status
        FROM order_items
        WHERE order_id = :order_id
    ");
    $itemsStmt->execute(['order_id' => $orderId]);
    $items = $itemsStmt->fetchAll();

    $restockStmt = $pdo->prepare("
        UPDATE products
        SET stock_quantity = stock_quantity + :qty
        WHERE id = :product_id
    ");

    foreach ($items as $item) {
        if ($item['status'] !== 'cancelled') {
            $restockStmt->execute([
                'qty' => (float) $item['quantity'],
                'product_id' => (int) $item['product_id']
            ]);
        }
    }

    // Mark items as cancelled
    $pdo->prepare("UPDATE order_items SET status = 'cancelled' WHERE order_id = :order_id")
        ->execute(['order_id' => $orderId]);

    // Update payment record if exists
    $pdo->prepare("UPDATE payments SET payment_status = 'failed' WHERE order_id = :order_id")
        ->execute(['order_id' => $orderId]);

    $pdo->commit();

    sendJsonResponse([
        'success' => true,
        'message' => 'Order cancelled successfully and stock was restored.',
        'data' => [
            'orderId' => $orderId,
            'status' => 'cancelled'
        ]
    ], 200);

} catch (Exception $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log("Error in buyer/orders/cancel.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to cancel order: ' . $e->getMessage()
    ], 500);
}
