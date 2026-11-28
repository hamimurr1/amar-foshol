<?php
/**
 * POST /api/admin/users/verify.php
 * Toggles or updates the verification status of a farmer or buyer account.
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
    $admin = requireAuthenticatedRole('admin', $pdo);

    $rawBody = file_get_contents('php://input');
    $body = json_decode($rawBody, true) ?: $_POST;

    $userId = isset($body['userId']) ? (int) $body['userId'] : (isset($body['id']) ? (int) $body['id'] : 0);

    if ($userId <= 0) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Invalid user ID.'
        ], 422);
    }

    $stmt = $pdo->prepare("SELECT id, full_name, role, is_verified FROM users WHERE id = :id LIMIT 1");
    $stmt->execute(['id' => $userId]);
    $targetUser = $stmt->fetch();

    if (!$targetUser) {
        sendJsonResponse([
            'success' => false,
            'message' => 'User not found.'
        ], 404);
    }

    // Toggle status or set explicit value
    $newStatus = isset($body['isVerified'])
        ? ($body['isVerified'] ? 1 : 0)
        : ($targetUser['is_verified'] ? 0 : 1);

    $updateStmt = $pdo->prepare("UPDATE users SET is_verified = :is_verified WHERE id = :id");
    $updateStmt->execute(['is_verified' => $newStatus, 'id' => $userId]);

    sendJsonResponse([
        'success' => true,
        'message' => "User verification status updated successfully.",
        'data' => [
            'userId' => $userId,
            'fullName' => $targetUser['full_name'],
            'isVerified' => (bool) $newStatus
        ]
    ], 200);

} catch (PDOException $e) {
    error_log("Error in admin/users/verify.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to update user verification status.'
    ], 500);
}
