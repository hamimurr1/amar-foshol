<?php
/**
 * GET /api/admin/users/get.php
 * Retrieves platform users with search and filtering for administrator management.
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
    $role = trim($_GET['role'] ?? '');
    $verified = trim($_GET['verified'] ?? '');

    $sql = "
        SELECT 
            u.id,
            u.full_name,
            u.email,
            u.phone,
            u.role,
            u.district,
            u.profile_image,
            u.last_login,
            u.is_verified,
            u.created_at,
            (SELECT COUNT(*) FROM products p WHERE p.farmer_id = u.id) AS product_count,
            (SELECT COUNT(*) FROM orders o WHERE o.buyer_id = u.id) AS order_count
        FROM users u
        WHERE 1 = 1
    ";

    $params = [];

    if ($search !== '') {
        $sql .= " AND (u.full_name LIKE :search OR u.email LIKE :search OR u.phone LIKE :search OR u.district LIKE :search)";
        $escaped = addcslashes($search, '%_\\');
        $params['search'] = '%' . $escaped . '%';
    }

    if ($role !== '' && strtolower($role) !== 'all') {
        $sql .= " AND u.role = :role";
        $params['role'] = $role;
    }

    if ($verified !== '' && strtolower($verified) !== 'all') {
        $sql .= " AND u.is_verified = :is_verified";
        $params['is_verified'] = ($verified === '1' || strtolower($verified) === 'verified') ? 1 : 0;
    }

    $sql .= " ORDER BY u.id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $users = $stmt->fetchAll();

    $formatted = array_map(function ($row) {
        return [
            'id' => (int) $row['id'],
            'fullName' => $row['full_name'],
            'email' => $row['email'],
            'phone' => $row['phone'],
            'role' => $row['role'],
            'district' => $row['district'],
            'profileImage' => $row['profile_image'] ?? null,
            'lastLogin' => $row['last_login'] ?? null,
            'isVerified' => (bool) $row['is_verified'],
            'productCount' => (int) $row['product_count'],
            'orderCount' => (int) $row['order_count'],
            'createdAt' => $row['created_at'],
        ];
    }, $users);

    sendJsonResponse([
        'success' => true,
        'count' => count($formatted),
        'data' => $formatted
    ], 200);

} catch (PDOException $e) {
    error_log("Error in admin/users/get.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to load platform users.'
    ], 500);
}
