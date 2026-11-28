<?php
/**
 * End-to-End Verification Test for Users Table & Login Logs Database Synchronization
 * 
 * Verifies:
 * 1. Register a new Farmer.
 * 2. Verify the Farmer appears in MySQL users table.
 * 3. Login as that Farmer.
 * 4. Verify a successful record appears in login_logs.
 * 5. Verify users.last_login updates.
 * 6. Register a new Buyer.
 * 7. Verify the Buyer appears in MySQL users table.
 * 8. Login as that Buyer.
 * 9. Verify a successful login log appears.
 * 10. Try an incorrect password and verify failed login logging.
 * 11. Open Admin Dashboard (via /api/admin/users/get.php) and confirm both new accounts appear.
 * 12. Refresh the dashboard and confirm the records remain.
 * 13. Confirm old users and existing orders remain intact.
 */

error_reporting(E_ALL);
ini_set('display_errors', '1');

require_once __DIR__ . '/../amar-foshol-backend/config/db.php';

echo "=== AMARFOSHOL USERS & LOGIN LOGS DATABASE SYNC TEST ===\n\n";

$baseUrl = 'http://localhost/amar-foshol-backend/api';
$pdo = getDbConnection();

// Check DB name
$currentDb = $pdo->query("SELECT DATABASE()")->fetchColumn();
echo "[DB CHECK] Active MySQL Database: {$currentDb}\n\n";

// Helper for HTTP requests
function sendApiRequest($url, $method = 'GET', $data = null, $cookieJar = null) {
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

    if ($cookieJar) {
        curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieJar);
        curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieJar);
    }

    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        if ($data) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Accept: application/json'
            ]);
        }
    }

    $body = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    return [
        'code' => $code,
        'body' => $body,
        'json' => json_decode($body, true)
    ];
}

$farmerCookieJar = tempnam(sys_get_temp_dir(), 'f_sync_');
$buyerCookieJar = tempnam(sys_get_temp_dir(), 'b_sync_');
$adminCookieJar = tempnam(sys_get_temp_dir(), 'a_sync_');

// Snapshot baseline user & order counts
$initialUserCount = (int) $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
$initialOrderCount = (int) $pdo->query("SELECT COUNT(*) FROM orders")->fetchColumn();
echo "[BASELINE] Initial Users: $initialUserCount | Initial Orders: $initialOrderCount\n\n";

// 1. Register a new Farmer
$timestamp = time();
$farmerEmail = "sync_farmer_{$timestamp}@test.com";
$farmerPhone = '017' . rand(10000000, 99999999);
$farmerPass = 'FarmSecure@123';

$farmerRegRes = sendApiRequest("$baseUrl/auth/register.php", 'POST', [
    'fullName' => 'Rahim Farmer Sync',
    'email' => $farmerEmail,
    'phone' => $farmerPhone,
    'password' => $farmerPass,
    'role' => 'farmer',
    'district' => 'Bogra'
], $farmerCookieJar);

if ($farmerRegRes['code'] === 201 && ($farmerRegRes['json']['success'] ?? false)) {
    $farmerUserId = (int) $farmerRegRes['json']['data']['id'];
    echo "[TEST 1] Register new Farmer: PASS (ID: $farmerUserId, Email: $farmerEmail)\n";
} else {
    echo "[TEST 1] Register new Farmer: FAIL (" . json_encode($farmerRegRes['json']) . ")\n";
    exit(1);
}

// 2. Verify Farmer in users table directly
$stmt = $pdo->prepare("SELECT id, full_name, email, phone, role, district, last_login, created_at FROM users WHERE id = ?");
$stmt->execute([$farmerUserId]);
$farmerDbRow = $stmt->fetch();
if ($farmerDbRow && $farmerDbRow['email'] === $farmerEmail && $farmerDbRow['role'] === 'farmer') {
    echo "[TEST 2] Verify Farmer in MySQL users table: PASS (Found in amar_foshol.users table)\n";
} else {
    echo "[TEST 2] Verify Farmer in MySQL users table: FAIL\n";
    exit(1);
}

// 3. Login as that Farmer
$farmerLoginRes = sendApiRequest("$baseUrl/auth/login.php", 'POST', [
    'emailOrPhone' => $farmerEmail,
    'password' => $farmerPass
], $farmerCookieJar);

if ($farmerLoginRes['code'] === 200 && ($farmerLoginRes['json']['success'] ?? false)) {
    echo "[TEST 3] Login as Farmer: PASS (Login successful)\n";
} else {
    echo "[TEST 3] Login as Farmer: FAIL (" . json_encode($farmerLoginRes['json']) . ")\n";
    exit(1);
}

// 4. Verify successful record in login_logs
$stmt = $pdo->prepare("SELECT id, user_id, identifier, status, login_time FROM login_logs WHERE user_id = ? AND status = 'success' ORDER BY id DESC LIMIT 1");
$stmt->execute([$farmerUserId]);
$farmerLog = $stmt->fetch();
if ($farmerLog && $farmerLog['status'] === 'success') {
    echo "[TEST 4] Verify successful record in login_logs table: PASS (Log ID: {$farmerLog['id']}, Time: {$farmerLog['login_time']})\n";
} else {
    echo "[TEST 4] Verify successful record in login_logs table: FAIL\n";
    exit(1);
}

// 5. Verify users.last_login updates
$stmt->execute([$farmerUserId]);
$stmt = $pdo->prepare("SELECT last_login FROM users WHERE id = ?");
$stmt->execute([$farmerUserId]);
$farmerLastLogin = $stmt->fetchColumn();
if ($farmerLastLogin !== null && $farmerLastLogin !== false) {
    echo "[TEST 5] Verify users.last_login updated in DB: PASS (last_login: $farmerLastLogin)\n";
} else {
    echo "[TEST 5] Verify users.last_login updated in DB: FAIL (last_login is NULL)\n";
    exit(1);
}

// 6. Register a new Buyer
$buyerEmail = "sync_buyer_{$timestamp}@test.com";
$buyerPhone = '018' . rand(10000000, 99999999);
$buyerPass = 'BuyerSecure@123';

$buyerRegRes = sendApiRequest("$baseUrl/auth/register.php", 'POST', [
    'fullName' => 'Karim Buyer Sync',
    'email' => $buyerEmail,
    'phone' => $buyerPhone,
    'password' => $buyerPass,
    'role' => 'buyer',
    'district' => 'Dhaka'
], $buyerCookieJar);

if ($buyerRegRes['code'] === 201 && ($buyerRegRes['json']['success'] ?? false)) {
    $buyerUserId = (int) $buyerRegRes['json']['data']['id'];
    echo "[TEST 6] Register new Buyer: PASS (ID: $buyerUserId, Email: $buyerEmail)\n";
} else {
    echo "[TEST 6] Register new Buyer: FAIL (" . json_encode($buyerRegRes['json']) . ")\n";
    exit(1);
}

// 7. Verify Buyer in MySQL users table
$stmt = $pdo->prepare("SELECT id, full_name, email, role FROM users WHERE id = ?");
$stmt->execute([$buyerUserId]);
$buyerDbRow = $stmt->fetch();
if ($buyerDbRow && $buyerDbRow['email'] === $buyerEmail && $buyerDbRow['role'] === 'buyer') {
    echo "[TEST 7] Verify Buyer in MySQL users table: PASS (Found in amar_foshol.users table)\n";
} else {
    echo "[TEST 7] Verify Buyer in MySQL users table: FAIL\n";
    exit(1);
}

// 8. Login as that Buyer
$buyerLoginRes = sendApiRequest("$baseUrl/auth/login.php", 'POST', [
    'emailOrPhone' => $buyerEmail,
    'password' => $buyerPass
], $buyerCookieJar);

if ($buyerLoginRes['code'] === 200 && ($buyerLoginRes['json']['success'] ?? false)) {
    echo "[TEST 8] Login as Buyer: PASS (Login successful)\n";
} else {
    echo "[TEST 8] Login as Buyer: FAIL\n";
    exit(1);
}

// 9. Verify successful login log appears for Buyer
$stmt = $pdo->prepare("SELECT id, user_id, status, login_time FROM login_logs WHERE user_id = ? AND status = 'success' ORDER BY id DESC LIMIT 1");
$stmt->execute([$buyerUserId]);
$buyerLog = $stmt->fetch();
if ($buyerLog && $buyerLog['status'] === 'success') {
    echo "[TEST 9] Verify successful Buyer login log in MySQL: PASS (Log ID: {$buyerLog['id']})\n";
} else {
    echo "[TEST 9] Verify Buyer login log in MySQL: FAIL\n";
    exit(1);
}

// 10. Try incorrect password and verify failed login logging
$failedLoginRes = sendApiRequest("$baseUrl/auth/login.php", 'POST', [
    'emailOrPhone' => $buyerEmail,
    'password' => 'WrongPassword!999'
]);

if ($failedLoginRes['code'] === 401) {
    // Check login_logs for failed attempt
    $stmt = $pdo->prepare("SELECT id, user_id, identifier, status, login_time FROM login_logs WHERE user_id = ? AND status = 'failed' ORDER BY id DESC LIMIT 1");
    $stmt->execute([$buyerUserId]);
    $failedLog = $stmt->fetch();
    if ($failedLog && $failedLog['status'] === 'failed') {
        echo "[TEST 10] Incorrect password rejection & failed login logging: PASS (Log ID: {$failedLog['id']}, status: failed)\n";
    } else {
        echo "[TEST 10] Failed login logging: FAIL (Failed log record not found in table)\n";
        exit(1);
    }
} else {
    echo "[TEST 10] Incorrect password rejection: FAIL (Expected 401, got {$failedLoginRes['code']})\n";
    exit(1);
}

// 11. Open Admin Dashboard and confirm both new accounts appear in user listing
// First login as Admin
$adminLoginRes = sendApiRequest("$baseUrl/auth/login.php", 'POST', [
    'emailOrPhone' => 'admin@amarfoshol.com',
    'password' => 'Farmer@123'
], $adminCookieJar);

if ($adminLoginRes['code'] !== 200) {
    echo "FAILED: Could not authenticate as Admin.\n";
    exit(1);
}

$adminUsersRes = sendApiRequest("$baseUrl/admin/users/get.php", 'GET', null, $adminCookieJar);
$adminUsers = $adminUsersRes['json']['data'] ?? [];
$foundFarmerInAdmin = false;
$foundBuyerInAdmin = false;

foreach ($adminUsers as $u) {
    if ($u['id'] == $farmerUserId && $u['email'] === $farmerEmail) {
        $foundFarmerInAdmin = true;
    }
    if ($u['id'] == $buyerUserId && $u['email'] === $buyerEmail) {
        $foundBuyerInAdmin = true;
    }
}

if ($foundFarmerInAdmin && $foundBuyerInAdmin) {
    echo "[TEST 11] Open Admin Dashboard (/api/admin/users/get.php): PASS (Both Farmer ID $farmerUserId and Buyer ID $buyerUserId appear in live listing)\n";
} else {
    echo "[TEST 11] Admin Dashboard user listing: FAIL (Farmer found: " . ($foundFarmerInAdmin ? 'YES' : 'NO') . ", Buyer found: " . ($foundBuyerInAdmin ? 'YES' : 'NO') . ")\n";
    exit(1);
}

// 12. Refresh Admin Dashboard (re-fetch) and confirm records remain
$adminUsersRes2 = sendApiRequest("$baseUrl/admin/users/get.php", 'GET', null, $adminCookieJar);
$adminUsers2 = $adminUsersRes2['json']['data'] ?? [];
$persistedCount = 0;
foreach ($adminUsers2 as $u) {
    if ($u['id'] == $farmerUserId || $u['id'] == $buyerUserId) {
        $persistedCount++;
    }
}
if ($persistedCount === 2) {
    echo "[TEST 12] Refresh Admin Dashboard & verify persistence: PASS (Records persist correctly)\n";
} else {
    echo "[TEST 12] Refresh Admin Dashboard: FAIL (Expected 2, found $persistedCount)\n";
    exit(1);
}

// 13. Confirm historical records, existing dummy users, and orders remain intact
$finalUserCount = (int) $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
$finalOrderCount = (int) $pdo->query("SELECT COUNT(*) FROM orders")->fetchColumn();

// Old admin check
$stmt = $pdo->query("SELECT email FROM users WHERE id = 42");
$adminRow = $stmt->fetch();

if ($finalUserCount === ($initialUserCount + 2) && $finalOrderCount === $initialOrderCount && ($adminRow['email'] ?? '') === 'admin@amarfoshol.com') {
    echo "[TEST 13] Integrity of historical records, orders, and dummy users: PASS\n";
} else {
    echo "[TEST 13] Integrity check: FAIL (Users: $finalUserCount, Orders: $finalOrderCount)\n";
    exit(1);
}

// Cleanup only the 2 test accounts created during this run
$pdo->beginTransaction();
$pdo->exec("DELETE FROM login_logs WHERE user_id IN ($farmerUserId, $buyerUserId)");
$pdo->exec("DELETE FROM users WHERE id IN ($farmerUserId, $buyerUserId)");
$pdo->commit();

@unlink($farmerCookieJar);
@unlink($buyerCookieJar);
@unlink($adminCookieJar);

echo "\n[CLEANUP] Ephemeral test accounts successfully purged. Live database integrity verified.\n";
echo "=== ALL 13 REAL DATABASE SYNCHRONIZATION TESTS PASSED PERFECTLY ===\n";
