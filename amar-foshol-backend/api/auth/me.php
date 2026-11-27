<?php
/**
 * GET /api/auth/me.php
 * Returns currently logged-in user profile from session.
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

$user = getAuthenticatedUser();

if (!$user) {
    sendJsonResponse([
        'success' => false,
        'authenticated' => false,
        'message' => 'Not authenticated.'
    ], 401);
}

sendJsonResponse([
    'success' => true,
    'authenticated' => true,
    'data' => $user
], 200);
