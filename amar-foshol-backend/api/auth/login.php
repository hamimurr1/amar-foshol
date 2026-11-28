<?php
/**
 * POST /api/auth/login.php
 * Authenticates users via email or phone and password, logs attempt in login_logs,
 * and initializes a secure session.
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

// Parse JSON or form data payload
$rawBody = file_get_contents('php://input');
$body = json_decode($rawBody, true) ?: $_POST;

$emailOrPhone = trim($body['emailOrPhone'] ?? $body['email_or_phone'] ?? $body['email'] ?? '');
$password = $body['password'] ?? '';

if ($emailOrPhone === '') {
    sendJsonResponse([
        'success' => false,
        'message' => 'Please enter your email or phone number.'
    ], 422);
}

if ($password === '') {
    sendJsonResponse([
        'success' => false,
        'message' => 'Please enter your password.'
    ], 422);
}

try {
    $pdo = getDbConnection();

    // Check user by email or phone (using distinct named parameters for PDO emulate_prepares=false)
    $stmt = $pdo->prepare("
        SELECT id, full_name, email, phone, password_hash, role, district, profile_image, is_verified, created_at
        FROM users
        WHERE email = :email_param OR phone = :phone_param
        LIMIT 1
    ");
    $stmt->execute([
        'email_param' => $emailOrPhone,
        'phone_param' => $emailOrPhone
    ]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        // Record failed login attempt
        recordLoginAttempt($pdo, $user ? (int) $user['id'] : null, $emailOrPhone, 'failed');

        sendJsonResponse([
            'success' => false,
            'message' => 'Invalid email/phone or password. Please verify your credentials.'
        ], 401);
    }

    // Record successful login attempt
    recordLoginAttempt($pdo, (int) $user['id'], $emailOrPhone, 'success');

    // Update users.last_login timestamp upon successful login
    try {
        $updateLoginStmt = $pdo->prepare("UPDATE users SET last_login = NOW() WHERE id = :id");
        $updateLoginStmt->execute(['id' => (int) $user['id']]);
    } catch (Exception $e) {
        error_log("Failed to update user last_login: " . $e->getMessage());
    }

    // Prevent session fixation by regenerating session ID upon login
    startAuthSession();
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];

    $userData = [
        'id' => (int) $user['id'],
        'fullName' => $user['full_name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'role' => $user['role'],
        'district' => $user['district'],
        'profileImage' => $user['profile_image'] ?? null,
        'lastLogin' => date('Y-m-d H:i:s'),
        'isVerified' => (bool) $user['is_verified'],
        'createdAt' => $user['created_at']
    ];

    sendJsonResponse([
        'success' => true,
        'message' => 'Login successful.',
        'data' => $userData
    ], 200);

} catch (PDOException $e) {
    error_log("Error in auth/login.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'An error occurred while logging in. Please try again.'
    ], 500);
}
