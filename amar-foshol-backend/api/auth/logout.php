<?php
/**
 * POST /api/auth/logout.php
 * Destroys current user session and clears session cookie.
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

startAuthSession();

// Unset all session variables
$_SESSION = [];

// Destroy session cookie if cookies are used
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000,
        $params['path'], $params['domain'],
        $params['secure'], $params['httponly']
    );
}

// Destroy session on server
session_destroy();

sendJsonResponse([
    'success' => true,
    'message' => 'Logged out successfully.'
], 200);
