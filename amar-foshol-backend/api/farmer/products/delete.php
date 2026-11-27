<?php
/**
 * POST /api/farmer/products/delete.php
 * Deletes a product owned by the currently authenticated farmer.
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

    $id = isset($body['id']) ? (int) $body['id'] : 0;
    if ($id <= 0) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Invalid product ID.'
        ], 422);
    }

    // Verify ownership before deleting
    $stmt = $pdo->prepare("SELECT id, name FROM products WHERE id = :id AND farmer_id = :farmer_id LIMIT 1");
    $stmt->execute(['id' => $id, 'farmer_id' => $farmerId]);
    $product = $stmt->fetch();

    if (!$product) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Product not found or you do not have permission to delete it.'
        ], 404);
    }

    $delStmt = $pdo->prepare("DELETE FROM products WHERE id = :id AND farmer_id = :farmer_id");
    $delStmt->execute(['id' => $id, 'farmer_id' => $farmerId]);

    sendJsonResponse([
        'success' => true,
        'message' => 'Product deleted successfully.',
        'data' => [
            'id' => $id,
            'name' => $product['name']
        ]
    ], 200);

} catch (PDOException $e) {
    error_log("Error in farmer/products/delete.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to delete product.'
    ], 500);
}
