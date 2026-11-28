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
$profileImage = trim($body['profileImage'] ?? $body['profile_image'] ?? '');

// Handle direct multipart profile photo upload during registration if provided
if (!empty($_FILES['photo']) || !empty($_FILES['profile_image']) || !empty($_FILES['image'])) {
    $uploadedFile = $_FILES['photo'] ?? ($_FILES['profile_image'] ?? $_FILES['image']);
    if (isset($uploadedFile['error']) && $uploadedFile['error'] === UPLOAD_ERR_OK) {
        $maxBytes = 5 * 1024 * 1024;
        if ($uploadedFile['size'] <= $maxBytes) {
            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $mimeType = $finfo->file($uploadedFile['tmp_name']);
            $allowedMimes = [
                'image/jpeg' => 'jpg',
                'image/jpg'  => 'jpg',
                'image/png'  => 'png',
                'image/webp' => 'webp'
            ];
            if (isset($allowedMimes[$mimeType])) {
                $ext = $allowedMimes[$mimeType];
                $uName = 'user_' . bin2hex(random_bytes(8)) . '_' . time() . '.' . $ext;
                $uDir = realpath(__DIR__ . '/../../uploads/profiles') ?: (__DIR__ . '/../../uploads/profiles');
                if (!is_dir($uDir)) {
                    mkdir($uDir, 0755, true);
                }
                if (move_uploaded_file($uploadedFile['tmp_name'], $uDir . DIRECTORY_SEPARATOR . $uName)) {
                    $profileImage = 'uploads/profiles/' . $uName;
                }
            }
        }
    }
}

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
    $checkEmailStmt = $pdo->prepare("SELECT id FROM users WHERE email = :email LIMIT 1");
    $checkEmailStmt->execute(['email' => $email]);
    if ($checkEmailStmt->fetch()) {
        sendJsonResponse([
            'success' => false,
            'message' => 'An account with this email address already exists. Please sign in.'
        ], 409);
    }

    // Check if phone number already registered
    $checkPhoneStmt = $pdo->prepare("SELECT id FROM users WHERE phone = :phone LIMIT 1");
    $checkPhoneStmt->execute(['phone' => $phone]);
    if ($checkPhoneStmt->fetch()) {
        sendJsonResponse([
            'success' => false,
            'message' => 'An account with this phone number already exists. Please sign in or use another number.'
        ], 409);
    }

    // Hash password with bcrypt
    $passwordHash = password_hash($password, PASSWORD_BCRYPT);

    // Insert user inside a transaction to ensure complete record creation
    $pdo->beginTransaction();

    $insertStmt = $pdo->prepare("
        INSERT INTO users (full_name, email, phone, password_hash, role, district, profile_image, is_verified, created_at)
        VALUES (:full_name, :email, :phone, :password_hash, :role, :district, :profile_image, :is_verified, NOW())
    ");

    $insertStmt->execute([
        'full_name' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'password_hash' => $passwordHash,
        'role' => $role,
        'district' => $district !== '' ? $district : null,
        'profile_image' => $profileImage !== '' ? $profileImage : null,
        'is_verified' => 0
    ]);

    $newUserId = (int) $pdo->lastInsertId();
    $pdo->commit();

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
        'profileImage' => $profileImage !== '' ? $profileImage : null,
        'isVerified' => false
    ];

    sendJsonResponse([
        'success' => true,
        'message' => 'Registration successful.',
        'data' => $userData
    ], 201);

} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log("Error in auth/register.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Failed to create account. Please try again.'
    ], 500);
}
