<?php
/**
 * GET /api/buyer/stats.php
 * Computes live summary metrics for the currently authenticated buyer.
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
    // Enforce buyer authentication
    $buyer = requireAuthenticatedRole('buyer', $pdo);
    $buyerId = (int) $buyer['id'];

    $stmt = $pdo->prepare("
        SELECT 
            COUNT(*) AS total_orders,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_orders,
            COUNT(CASE WHEN status = 'confirmed' THEN 1 END) AS confirmed_orders,
            COUNT(CASE WHEN status = 'shipped' THEN 1 END) AS shipped_orders,
            COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS completed_orders,
            COUNT(CASE WHEN status = 'cancelled' THEN 1 END) AS cancelled_orders,
            COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_price ELSE 0 END), 0) AS total_spent
        FROM orders
        WHERE buyer_id = :buyer_id
    ");
    $stmt->execute(['buyer_id' => $buyerId]);
    $stats = $stmt->fetch();

    sendJsonResponse([
        'success' => true,
        'data' => [
            'totalOrders' => (int) $stats['total_orders'],
            'pendingOrders' => (int) $stats['pending_orders'],
            'confirmedOrders' => (int) $stats['confirmed_orders'],
            'shippedOrders' => (int) $stats['shipped_orders'],
            'completedOrders' => (int) $stats['completed_orders'],
            'cancelledOrders' => (int) $stats['cancelled_orders'],
            'totalSpent' => (float) $stats['total_spent']
        ]
    ], 200);

} catch (PDOException $e) {
    error_log("Error in buyer/stats.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to calculate buyer statistics.'
    ], 500);
}
