<?php
/**
 * GET /api/farmer/stats.php
 * Computes live metrics and summary statistics for the authenticated farmer,
 * accurately aggregating from both product inventory and multi-item order fulfillment.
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
    // Enforce farmer authentication
    $farmer = requireAuthenticatedRole('farmer', $pdo);
    $farmerId = (int) $farmer['id'];

    // 1. Product inventory counts
    $prodStmt = $pdo->prepare("
        SELECT 
            COUNT(*) AS total_products,
            COUNT(CASE WHEN stock_quantity > 0 THEN 1 END) AS available_products,
            COUNT(CASE WHEN stock_quantity <= 0 THEN 1 END) AS out_of_stock_products,
            COUNT(CASE WHEN stock_quantity > 0 AND stock_quantity <= 10 THEN 1 END) AS low_stock_products
        FROM products
        WHERE farmer_id = :farmer_id
    ");
    $prodStmt->execute(['farmer_id' => $farmerId]);
    $prodStats = $prodStmt->fetch();

    // 2. Order statistics and sales from order_items
    $orderStmt = $pdo->prepare("
        SELECT 
            COUNT(DISTINCT oi.order_id) AS total_orders,
            COUNT(CASE WHEN oi.status = 'pending' THEN 1 END) AS pending_orders,
            COUNT(CASE WHEN oi.status = 'confirmed' THEN 1 END) AS confirmed_orders,
            COUNT(CASE WHEN oi.status = 'shipped' THEN 1 END) AS shipped_orders,
            COUNT(CASE WHEN oi.status = 'delivered' THEN 1 END) AS completed_orders,
            COUNT(CASE WHEN oi.status = 'cancelled' THEN 1 END) AS cancelled_orders,
            COALESCE(SUM(CASE WHEN oi.status IN ('confirmed', 'shipped', 'delivered') THEN oi.total_price ELSE 0 END), 0) AS total_sales
        FROM order_items oi
        WHERE oi.farmer_id = :farmer_id
    ");
    $orderStmt->execute(['farmer_id' => $farmerId]);
    $orderStats = $orderStmt->fetch();

    sendJsonResponse([
        'success' => true,
        'data' => [
            'totalProducts' => (int) $prodStats['total_products'],
            'availableProducts' => (int) $prodStats['available_products'],
            'outOfStockProducts' => (int) $prodStats['out_of_stock_products'],
            'lowStockProducts' => (int) $prodStats['low_stock_products'],
            'totalOrders' => (int) $orderStats['total_orders'],
            'pendingOrders' => (int) $orderStats['pending_orders'],
            'confirmedOrders' => (int) $orderStats['confirmed_orders'],
            'shippedOrders' => (int) $orderStats['shipped_orders'],
            'completedOrders' => (int) $orderStats['completed_orders'],
            'cancelledOrders' => (int) $orderStats['cancelled_orders'],
            'totalSales' => (float) $orderStats['total_sales']
        ]
    ], 200);

} catch (PDOException $e) {
    error_log("Error in farmer/stats.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to calculate farmer metrics.'
    ], 500);
}
