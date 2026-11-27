<?php
/**
 * POST /api/orders/update-status.php
 * Unified status update endpoint handling:
 * 1. Farmer fulfillment status updates for their own crops.
 * 2. Buyer cancellation requests for pending orders.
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
    $currentUser = getAuthenticatedUser($pdo);

    if (!$currentUser) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Authentication required.'
        ], 401);
    }

    $rawBody = file_get_contents('php://input');
    $body = json_decode($rawBody, true) ?: $_POST;

    $orderId = isset($body['orderId']) ? (int) $body['orderId'] : (isset($body['id']) ? (int) $body['id'] : 0);
    $itemId = isset($body['itemId']) ? (int) $body['itemId'] : (isset($body['orderItemId']) ? (int) $body['orderItemId'] : 0);
    $newStatus = trim($body['status'] ?? '');

    // Case 1: Farmer updating item fulfillment
    if ($currentUser['role'] === 'farmer') {
        require_once __DIR__ . '/../farmer/orders/update-status.php';
        exit;
    }

    // Case 2: Buyer requesting order cancellation
    if ($currentUser['role'] === 'buyer') {
        if ($orderId <= 0) {
            sendJsonResponse([
                'success' => false,
                'message' => 'Invalid order ID.'
            ], 422);
        }

        if ($newStatus !== 'cancelled') {
            sendJsonResponse([
                'success' => false,
                'message' => 'Buyers are only permitted to cancel pending orders.'
            ], 403);
        }

        $checkStmt = $pdo->prepare("
            SELECT id, status, total_price
            FROM orders
            WHERE id = :id AND buyer_id = :buyer_id
            LIMIT 1
        ");
        $checkStmt->execute([
            'id' => $orderId,
            'buyer_id' => (int) $currentUser['id']
        ]);
        $order = $checkStmt->fetch();

        if (!$order) {
            sendJsonResponse([
                'success' => false,
                'message' => 'Order not found or does not belong to your account.'
            ], 404);
        }

        if ($order['status'] !== 'pending') {
            sendJsonResponse([
                'success' => false,
                'message' => 'Cannot cancel an order that is already confirmed, shipped, or delivered.'
            ], 400);
        }

        $pdo->beginTransaction();

        // 1. Cancel master order
        $pdo->prepare("UPDATE orders SET status = 'cancelled' WHERE id = :id")
            ->execute(['id' => $orderId]);

        // 2. Fetch all items in order to restore stock
        $itemsStmt = $pdo->prepare("SELECT product_id, quantity FROM order_items WHERE order_id = :order_id");
        $itemsStmt->execute(['order_id' => $orderId]);
        $items = $itemsStmt->fetchAll();

        // Restock products
        $restockStmt = $pdo->prepare("UPDATE products SET stock_quantity = stock_quantity + :qty WHERE id = :id");
        foreach ($items as $it) {
            $restockStmt->execute([
                'qty' => (float) $it['quantity'],
                'id' => (int) $it['product_id']
            ]);
        }

        // 3. Mark all order_items as cancelled
        $pdo->prepare("UPDATE order_items SET status = 'cancelled' WHERE order_id = :order_id")
            ->execute(['order_id' => $orderId]);

        $pdo->commit();

        sendJsonResponse([
            'success' => true,
            'message' => 'Order #ORD-' . str_pad((string)$orderId, 6, '0', STR_PAD_LEFT) . ' has been cancelled.',
            'data' => [
                'orderId' => $orderId,
                'status' => 'cancelled'
            ]
        ], 200);
    }

    sendJsonResponse([
        'success' => false,
        'message' => 'Unauthorized role for order status update.'
    ], 403);

} catch (Exception $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log("Error in orders/update-status.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to update order status: ' . $e->getMessage()
    ], 500);
}
