<?php
/**
 * POST /api/farmer/orders/update-status.php
 * Updates the fulfillment status of an order item received by the authenticated farmer.
 * Strictly guarantees that a farmer can ONLY update items belonging to their own products.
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

    $itemId = isset($body['itemId']) ? (int) $body['itemId'] : (isset($body['orderItemId']) ? (int) $body['orderItemId'] : (isset($body['id']) ? (int) $body['id'] : 0));
    $orderId = isset($body['orderId']) ? (int) $body['orderId'] : 0;
    $newStatus = trim($body['status'] ?? '');

    $allowedStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

    if (!in_array($newStatus, $allowedStatuses, true)) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Invalid order status. Allowed statuses: ' . implode(', ', $allowedStatuses)
        ], 422);
    }

    // 1. Locate the item(s) belonging strictly to this farmer
    $items = [];
    if ($itemId > 0) {
        $stmt = $pdo->prepare("
            SELECT id, order_id, product_id, quantity, status
            FROM order_items
            WHERE id = :id AND farmer_id = :farmer_id
            LIMIT 1
        ");
        $stmt->execute(['id' => $itemId, 'farmer_id' => $farmerId]);
        $row = $stmt->fetch();
        if ($row) {
            $items[] = $row;
        }
    } elseif ($orderId > 0) {
        $stmt = $pdo->prepare("
            SELECT id, order_id, product_id, quantity, status
            FROM order_items
            WHERE order_id = :order_id AND farmer_id = :farmer_id
        ");
        $stmt->execute(['order_id' => $orderId, 'farmer_id' => $farmerId]);
        $items = $stmt->fetchAll();
    }

    if (empty($items)) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Order item not found or you do not have permission to modify another farmer’s items.'
        ], 404);
    }

    $pdo->beginTransaction();

    $parentOrderId = (int) $items[0]['order_id'];

    // Update each item belonging to this farmer
    $updateStmt = $pdo->prepare("
        UPDATE order_items
        SET status = :status
        WHERE id = :id AND farmer_id = :farmer_id
    ");

    $restockStmt = $pdo->prepare("
        UPDATE products
        SET stock_quantity = stock_quantity + :quantity
        WHERE id = :product_id
    ");

    foreach ($items as $it) {
        $oldStatus = $it['status'];

        $updateStmt->execute([
            'status' => $newStatus,
            'id' => (int) $it['id'],
            'farmer_id' => $farmerId
        ]);

        // If newly cancelled, restore product stock quantity
        if ($newStatus === 'cancelled' && $oldStatus !== 'cancelled') {
            $restockStmt->execute([
                'quantity' => (float) $it['quantity'],
                'product_id' => (int) $it['product_id']
            ]);
        }
    }

    // 2. Synchronize parent order status based on all items in this order
    $allSiblingStmt = $pdo->prepare("
        SELECT status
        FROM order_items
        WHERE order_id = :order_id
    ");
    $allSiblingStmt->execute(['order_id' => $parentOrderId]);
    $siblingStatuses = $allSiblingStmt->fetchAll(PDO::FETCH_COLUMN);

    $computedOrderStatus = 'pending';
    if (!empty($siblingStatuses)) {
        $unique = array_unique($siblingStatuses);
        if (count($unique) === 1 && reset($unique) === 'delivered') {
            $computedOrderStatus = 'delivered';
        } elseif (count($unique) === 1 && reset($unique) === 'cancelled') {
            $computedOrderStatus = 'cancelled';
        } elseif (!in_array('pending', $siblingStatuses, true) && in_array('shipped', $siblingStatuses, true)) {
            $computedOrderStatus = 'shipped';
        } elseif (in_array('confirmed', $siblingStatuses, true) || in_array('shipped', $siblingStatuses, true)) {
            $computedOrderStatus = 'confirmed';
        }
    }

    $orderSyncStmt = $pdo->prepare("
        UPDATE orders
        SET status = :status
        WHERE id = :order_id
    ");
    $orderSyncStmt->execute([
        'status' => $computedOrderStatus,
        'order_id' => $parentOrderId
    ]);

    // If delivered, mark payment as paid/completed
    if ($computedOrderStatus === 'delivered') {
        $pdo->prepare("UPDATE orders SET payment_status = 'paid' WHERE id = :id")
            ->execute(['id' => $parentOrderId]);
        $pdo->prepare("UPDATE payments SET payment_status = 'completed' WHERE order_id = :id")
            ->execute(['id' => $parentOrderId]);
    }

    $pdo->commit();

    sendJsonResponse([
        'success' => true,
        'message' => "Order item status updated to '{$newStatus}'.",
        'data' => [
            'orderId' => $parentOrderId,
            'itemId' => (int) $items[0]['id'],
            'itemStatus' => $newStatus,
            'parentOrderStatus' => $computedOrderStatus
        ]
    ], 200);

} catch (Exception $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log("Error in farmer/orders/update-status.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to update order status: ' . $e->getMessage()
    ], 500);
}
