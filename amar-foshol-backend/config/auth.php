<?php
/**
 * AmarFoshol Backend - Session & Authentication Helper
 * Provides hardened session startup, session validation, user session management,
 * role authorization, and login attempt auditing.
 */

require_once __DIR__ . '/db.php';

/**
 * Start or resume a hardened PHP session with secure cookie parameters.
 */
function startAuthSession() {
    if (session_status() === PHP_SESSION_NONE) {
        // Enforce strict session mode
        ini_set('session.use_strict_mode', '1');

        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
                   (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443);

        session_set_cookie_params([
            'lifetime' => 86400 * 7, // 7 days
            'path' => '/',
            'domain' => '',
            'secure' => $isHttps,
            'httponly' => true,      // Prevent JavaScript access to session cookie
            'samesite' => 'Lax'      // Protect against CSRF
        ]);

        session_start();
    }
}

/**
 * Retrieve authenticated user from current session, or null if not logged in.
 *
 * @param PDO|null $pdo Optional existing PDO instance
 * @return array|null User record (without password_hash) or null
 */
function getAuthenticatedUser($pdo = null) {
    startAuthSession();

    if (empty($_SESSION['user_id'])) {
        return null;
    }

    try {
        if ($pdo === null) {
            $pdo = getDbConnection();
        }

        $stmt = $pdo->prepare("
            SELECT id, full_name, email, phone, role, district, profile_image, last_login, is_verified, created_at
            FROM users
            WHERE id = :id
            LIMIT 1
        ");
        $stmt->execute(['id' => (int) $_SESSION['user_id']]);
        $user = $stmt->fetch();

        if ($user) {
            return [
                'id' => (int) $user['id'],
                'fullName' => $user['full_name'],
                'email' => $user['email'],
                'phone' => $user['phone'],
                'role' => $user['role'],
                'district' => $user['district'],
                'profileImage' => $user['profile_image'] ?? null,
                'lastLogin' => $user['last_login'] ?? null,
                'isVerified' => (bool) $user['is_verified'],
                'createdAt' => $user['created_at']
            ];
        }

        // If user no longer exists in DB, invalidate session
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params['path'], $params['domain'],
                $params['secure'], $params['httponly']
            );
        }
        session_destroy();
        return null;

    } catch (PDOException $e) {
        error_log("Error in getAuthenticatedUser: " . $e->getMessage());
        return null;
    }
}

/**
 * Enforce that the user is authenticated and matches one of the allowed roles.
 * Returns the authenticated user array, or terminates with 401/403 JSON response.
 *
 * @param string|array $allowedRoles
 * @param PDO|null $pdo
 * @return array Authenticated user data
 */
function requireAuthenticatedRole($allowedRoles, $pdo = null) {
    if ($pdo === null) {
        $pdo = getDbConnection();
    }

    $user = getAuthenticatedUser($pdo);
    if (!$user) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Unauthorized. Please log in to access this resource.'
        ], 401);
    }

    $roles = is_array($allowedRoles) ? $allowedRoles : [$allowedRoles];
    if (!in_array($user['role'], $roles, true)) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Forbidden. You do not have permission to access this resource.'
        ], 403);
    }

    return $user;
}

/**
 * Record a login attempt (successful or failed) in login_logs table.
 *
 * @param PDO $pdo
 * @param int|null $userId
 * @param string|null $identifier Email or phone used to attempt login
 * @param string $status 'success' or 'failed'
 */
function recordLoginAttempt($pdo, $userId, $identifier, $status) {
    try {
        $ip = $_SERVER['REMOTE_ADDR'] ?? null;
        $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? null;

        $stmt = $pdo->prepare("
            INSERT INTO login_logs (user_id, identifier, status, ip_address, user_agent, login_time)
            VALUES (:user_id, :identifier, :status, :ip_address, :user_agent, NOW())
        ");
        $stmt->execute([
            'user_id' => $userId ? (int) $userId : null,
            'identifier' => $identifier ? mb_substr($identifier, 0, 100) : null,
            'status' => in_array($status, ['success', 'failed'], true) ? $status : 'failed',
            'ip_address' => $ip ? mb_substr($ip, 0, 45) : null,
            'user_agent' => $userAgent ? mb_substr($userAgent, 0, 500) : null,
        ]);
    } catch (Exception $e) {
        error_log("Failed to record login log: " . $e->getMessage());
    }
}
