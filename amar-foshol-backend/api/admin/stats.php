<?php
/**
 * GET /api/admin/stats.php
 * Computes platform-wide analytics and overview metrics for the administrator.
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
    // Enforce admin authentication via session
    $admin = requireAuthenticatedRole('admin', $pdo);

    // 1. User metrics
    $userStats = $pdo->query("
        SELECT 
            COUNT(*) AS total_users,
            COUNT(CASE WHEN role = 'farmer' THEN 1 END) AS total_farmers,
            COUNT(CASE WHEN role = 'buyer' THEN 1 END) AS total_buyers,
            COUNT(CASE WHEN role = 'admin' THEN 1 END) AS total_admins,
            COUNT(CASE WHEN role = 'farmer' AND is_verified = 1 THEN 1 END) AS verified_farmers,
            COUNT(CASE WHEN role = 'farmer' AND is_verified = 0 THEN 1 END) AS unverified_farmers
        FROM users
    ")->fetch();

    // 2. Product metrics
    $prodStats = $pdo->query("
        SELECT 
            COUNT(*) AS total_products,
            COUNT(CASE WHEN stock_quantity > 0 THEN 1 END) AS in_stock_products,
            COUNT(CASE WHEN stock_quantity <= 0 THEN 1 END) AS out_of_stock_products
        FROM products
    ")->fetch();

    // 3. Order & Financial metrics
    $orderStats = $pdo->query("
        SELECT 
            COUNT(*) AS total_orders,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_orders,
            COUNT(CASE WHEN status = 'confirmed' THEN 1 END) AS confirmed_orders,
            COUNT(CASE WHEN status = 'shipped' THEN 1 END) AS shipped_orders,
            COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered_orders,
            COUNT(CASE WHEN status = 'cancelled' THEN 1 END) AS cancelled_orders,
            COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_price ELSE 0 END), 0) AS total_revenue,
            COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total_price ELSE NULL END), 0) AS avg_order_value
        FROM orders
    ")->fetch();

    // 4. Audit Log metrics
    $logStats = $pdo->query("
        SELECT 
            COUNT(*) AS total_logs,
            COUNT(CASE WHEN status = 'success' THEN 1 END) AS successful_logins,
            COUNT(CASE WHEN status = 'failed' THEN 1 END) AS failed_logins
        FROM login_logs
    ")->fetch();

    sendJsonResponse([
        'success' => true,
        'data' => [
            'users' => [
                'total' => (int) $userStats['total_users'],
                'farmers' => (int) $userStats['total_farmers'],
                'buyers' => (int) $userStats['total_buyers'],
                'admins' => (int) $userStats['total_admins'],
                'verifiedFarmers' => (int) $userStats['verified_farmers'],
                'unverifiedFarmers' => (int) $userStats['unverified_farmers'],
            ],
            'products' => [
                'total' => (int) $prodStats['total_products'],
                'inStock' => (int) $prodStats['in_stock_products'],
                'outOfStock' => (int) $prodStats['out_of_stock_products'],
            ],
            'orders' => [
                'total' => (int) $orderStats['total_orders'],
                'pending' => (int) $orderStats['pending_orders'],
                'confirmed' => (int) $orderStats['confirmed_orders'],
                'shipped' => (int) $orderStats['shipped_orders'],
                'delivered' => (int) $orderStats['delivered_orders'],
                'cancelled' => (int) $orderStats['cancelled_orders'],
                'totalRevenue' => (float) $orderStats['total_revenue'],
                'avgOrderValue' => round((float) $orderStats['avg_order_value'], 2),
            ],
            'logs' => [
                'total' => (int) $logStats['total_logs'],
                'successful' => (int) $logStats['successful_logins'],
                'failed' => (int) $logStats['failed_logins'],
            ]
        ]
    ], 200);

} catch (PDOException $e) {
    error_log("Error in admin/stats.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to calculate administrator statistics.'
    ], 500);
}
