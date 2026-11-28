<?php
/**
 * POST /api/upload/profile-image.php
 * Securely uploads a user profile photo (can be called during registration before login, or by logged-in users).
 * Validates MIME type using fileinfo, enforces 5 MB limit, assigns cryptographically unique name,
 * and saves to uploads/profiles/.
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

try {
    if (empty($_FILES['photo']) && empty($_FILES['profile_image']) && empty($_FILES['image'])) {
        sendJsonResponse([
            'success' => false,
            'message' => 'No profile image file was uploaded.'
        ], 422);
    }

    $file = $_FILES['photo'] ?? ($_FILES['profile_image'] ?? $_FILES['image']);

    if (!isset($file['error']) || $file['error'] !== UPLOAD_ERR_OK) {
        $uploadErrors = [
            UPLOAD_ERR_INI_SIZE   => 'The uploaded file exceeds the upload_max_filesize directive.',
            UPLOAD_ERR_FORM_SIZE  => 'The uploaded file exceeds the MAX_FILE_SIZE directive.',
            UPLOAD_ERR_PARTIAL    => 'The uploaded file was only partially uploaded.',
            UPLOAD_ERR_NO_FILE    => 'No file was uploaded.',
            UPLOAD_ERR_NO_TMP_DIR => 'Missing temporary upload directory on server.',
            UPLOAD_ERR_CANT_WRITE => 'Failed to write profile photo to disk.',
            UPLOAD_ERR_EXTENSION  => 'A PHP extension stopped the file upload.'
        ];
        $msg = $uploadErrors[$file['error'] ?? UPLOAD_ERR_NO_FILE] ?? 'An error occurred during file upload.';
        sendJsonResponse([
            'success' => false,
            'message' => $msg
        ], 422);
    }

    // Enforce 5 MB limit
    $maxBytes = 5 * 1024 * 1024; // 5 MB
    if ($file['size'] > $maxBytes) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Profile photo size exceeds maximum limit of 5 MB.'
        ], 422);
    }

    // Verify MIME type using PHP fileinfo
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mimeType = $finfo->file($file['tmp_name']);

    $allowedMimes = [
        'image/jpeg' => 'jpg',
        'image/jpg'  => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp'
    ];

    if (!isset($allowedMimes[$mimeType])) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Invalid file format. Only JPG, PNG, and WEBP profile photos are allowed.'
        ], 422);
    }

    $extension = $allowedMimes[$mimeType];

    // Double-check image validity using getimagesize()
    $imageInfo = @getimagesize($file['tmp_name']);
    if ($imageInfo === false) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Uploaded file is not a valid image.'
        ], 422);
    }

    // Generate unique server-side filename
    $uniqueName = 'user_' . bin2hex(random_bytes(8)) . '_' . time() . '.' . $extension;

    $uploadDir = realpath(__DIR__ . '/../../uploads/profiles');
    if (!$uploadDir) {
        $uploadDir = __DIR__ . '/../../uploads/profiles';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
    }

    $targetPath = $uploadDir . DIRECTORY_SEPARATOR . $uniqueName;

    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Failed to save profile photo on the server.'
        ], 500);
    }

    // Relative web path from backend root: uploads/profiles/...
    $relativePath = 'uploads/profiles/' . $uniqueName;

    sendJsonResponse([
        'success' => true,
        'message' => 'Profile photo uploaded successfully.',
        'data' => [
            'imageUrl' => $relativePath,
            'profileImage' => $relativePath,
            'fileName' => $uniqueName,
            'originalName' => htmlspecialchars($file['name'], ENT_QUOTES, 'UTF-8'),
            'size' => $file['size'],
            'mimeType' => $mimeType
        ]
    ], 200);

} catch (Exception $e) {
    error_log("Error in profile-image.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Internal server error while processing profile photo upload.'
    ], 500);
}
