<?php
/**
 * AmarFoshol Backend - Database Connection & Configuration
 * Provides secure PDO database connections, CORS management, and JSON response helpers.
 */

// Enable error reporting in development, but suppress displaying raw HTML errors to prevent leaking credentials
error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');

/**
 * Handle Cross-Origin Resource Sharing (CORS) headers for React frontend.
 */
function handleCors() {
    $allowedOrigins = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:3000',
        'http://127.0.0.1:3000'
    ];

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    if (in_array($origin, $allowedOrigins, true)) {
        header("Access-Control-Allow-Origin: {$origin}");
        header("Access-Control-Allow-Credentials: true");
    } else {
        // Fallback for same-origin, curl, server-to-server or non-credentialed requests
        header("Access-Control-Allow-Origin: *");
    }

    header("Vary: Origin");
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept");
    header("Access-Control-Max-Age: 86400"); // Cache preflight for 24 hours

    // Intercept and exit early for preflight OPTIONS requests
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

/**
 * Standardized JSON response helper.
 *
 * @param mixed $data Data payload to return
 * @param int $statusCode HTTP status code (default: 200)
 */
function sendJsonResponse($data, int $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

/**
 * Returns a configured PDO instance connected to the amar_foshol database.
 *
 * @param bool $throwOnFailure If true, rethrows PDOException instead of exiting immediately
 * @return PDO
 * @throws PDOException
 */
function getDbConnection(bool $throwOnFailure = false): PDO {
    static $pdo = null;

    if ($pdo !== null) {
        return $pdo;
    }

    // Default configuration for standard XAMPP environment
    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $port = getenv('DB_PORT') ?: '3306';
    $dbname = getenv('DB_NAME') ?: 'amar_foshol';
    $user = getenv('DB_USER') ?: 'root';
    $password = getenv('DB_PASS') !== false ? getenv('DB_PASS') : '';
    $charset = 'utf8mb4';

    $dsn = "mysql:host={$host};port={$port};dbname={$dbname};charset={$charset}";

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES {$charset} COLLATE utf8mb4_unicode_ci"
    ];

    try {
        $pdo = new PDO($dsn, $user, $password, $options);
        return $pdo;
    } catch (PDOException $e) {
        error_log("Database connection error: " . $e->getMessage());

        if ($throwOnFailure) {
            throw $e;
        }

        sendJsonResponse([
            'success' => false,
            'message' => 'Database connection failed. Please ensure MySQL is started in XAMPP.',
            'code' => 'DB_CONNECTION_ERROR'
        ], 500);
    }
}
