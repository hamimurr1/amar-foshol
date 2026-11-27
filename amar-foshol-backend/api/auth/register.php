<?php
/**
 * POST /api/auth/register.php
 * Handles user registration for farmers and buyers.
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

$fullName = trim($body['fullName'] ?? $body['full_name'] ?? '');
$email = strtolower(trim($body['email'] ?? ''));
$phone = trim($body['phone'] ?? '');
$password = $body['password'] ?? '';
$confirmPassword = $body['confirmPassword'] ?? $body['confirm_password'] ?? '';
$role = strtolower(trim($body['role'] ?? 'buyer'));
$district = trim($body['district'] ?? '');

// Validation
if ($fullName === '') {
    sendJsonResponse([
        'success' => false,
        'message' => 'Full name is required.'
    ], 422);
}

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJsonResponse([
        'success' => false,
        'message' => 'A valid email address is required.'
    ], 422);
}

if ($phone === '') {
    sendJsonResponse([
        'success' => false,
        'message' => 'Phone number is required.'
    ], 422);
}

if (strlen($password) < 6) {
    sendJsonResponse([
        'success' => false,
        'message' => 'Password must be at least 6 characters long.'
    ], 422);
}

if ($confirmPassword !== '' && $password !== $confirmPassword) {
    sendJsonResponse([
        'success' => false,
        'message' => 'Passwords do not match.'
    ], 422);
}

if (!in_array($role, ['farmer', 'buyer'], true)) {
    sendJsonResponse([
        'success' => false,
        'message' => 'Invalid account role. Must be farmer or buyer.'
    ], 422);
}

try {
    $pdo = getDbConnection();

    // Check if email already registered
    $checkStmt = $pdo->prepare("SELECT id FROM users WHERE email = :email LIMIT 1");
    $checkStmt->execute(['email' => $email]);
    if ($checkStmt->fetch()) {
        sendJsonResponse([
            'success' => false,
            'message' => 'An account with this email address already exists. Please sign in.'
        ], 409);
    }

    // Hash password with bcrypt
    $passwordHash = password_hash($password, PASSWORD_BCRYPT);

    // Insert user
    $insertStmt = $pdo->prepare("
        INSERT INTO users (full_name, email, phone, password_hash, role, district, is_verified)
        VALUES (:full_name, :email, :phone, :password_hash, :role, :district, :is_verified)
    ");

    $insertStmt->execute([
        'full_name' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'password_hash' => $passwordHash,
        'role' => $role,
        'district' => $district !== '' ? $district : null,
        'is_verified' => 0
    ]);

    $newUserId = (int) $pdo->lastInsertId();

    // Establish session immediately upon registration
    startAuthSession();
    session_regenerate_id(true);
    $_SESSION['user_id'] = $newUserId;

    $userData = [
        'id' => $newUserId,
        'fullName' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'role' => $role,
        'district' => $district,
        'isVerified' => false
    ];

    sendJsonResponse([
        'success' => true,
        'message' => 'Registration successful.',
        'data' => $userData
    ], 201);

} catch (PDOException $e) {
    error_log("Error in auth/register.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to create account. Please try again.'
    ], 500);
}
