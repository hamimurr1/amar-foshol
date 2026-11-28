<?php
/**
 * POST /api/upload/product-image.php
 * Securely uploads an agricultural product crop image for authenticated farmers.
 * Validates MIME type using fileinfo, enforces 5 MB limit, assigns cryptographically unique name,
 * and saves to uploads/products/.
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
    $pdo = getDbConnection();
    // Only authenticated farmers can upload product images
    $farmer = requireAuthenticatedRole('farmer', $pdo);

    if (empty($_FILES['image']) || !isset($_FILES['image']['error'])) {
        sendJsonResponse([
            'success' => false,
            'message' => 'No image file was uploaded.'
        ], 422);
    }

    $file = $_FILES['image'];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        $uploadErrors = [
            UPLOAD_ERR_INI_SIZE   => 'The uploaded file exceeds the upload_max_filesize directive.',
            UPLOAD_ERR_FORM_SIZE  => 'The uploaded file exceeds the MAX_FILE_SIZE directive.',
            UPLOAD_ERR_PARTIAL    => 'The uploaded file was only partially uploaded.',
            UPLOAD_ERR_NO_FILE    => 'No file was uploaded.',
            UPLOAD_ERR_NO_TMP_DIR => 'Missing temporary upload directory on server.',
            UPLOAD_ERR_CANT_WRITE => 'Failed to write image file to disk.',
            UPLOAD_ERR_EXTENSION  => 'A PHP extension stopped the file upload.'
        ];
        $msg = $uploadErrors[$file['error']] ?? 'An error occurred during file upload.';
        sendJsonResponse([
            'success' => false,
            'message' => $msg
        ], 422);
    }

    // Enforce 5 MB maximum file size
    $maxBytes = 5 * 1024 * 1024; // 5 MB
    if ($file['size'] > $maxBytes) {
        sendJsonResponse([
            'success' => false,
            'message' => 'File size exceeds maximum limit of 5 MB.'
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
            'message' => 'Invalid file format. Only JPG, PNG, and WEBP images are allowed.'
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

    // Generate unique server-side filename (never trust user-supplied filenames)
    $uniqueName = 'prod_' . bin2hex(random_bytes(8)) . '_' . time() . '.' . $extension;

    $uploadDir = realpath(__DIR__ . '/../../uploads/products');
    if (!$uploadDir) {
        $uploadDir = __DIR__ . '/../../uploads/products';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
    }

    $targetPath = $uploadDir . DIRECTORY_SEPARATOR . $uniqueName;

    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Failed to save uploaded image on the server.'
        ], 500);
    }

    // Relative web path from backend root: uploads/products/...
    $relativePath = 'uploads/products/' . $uniqueName;

    sendJsonResponse([
        'success' => true,
        'message' => 'Product image uploaded successfully.',
        'data' => [
            'imageUrl' => $relativePath,
            'fileName' => $uniqueName,
            'originalName' => htmlspecialchars($file['name'], ENT_QUOTES, 'UTF-8'),
            'size' => $file['size'],
            'mimeType' => $mimeType
        ]
    ], 200);

} catch (Exception $e) {
    error_log("Error in product-image.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Internal server error while processing image upload.'
    ], 500);
}
