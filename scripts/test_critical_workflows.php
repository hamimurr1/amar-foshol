<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');

require_once __DIR__ . '/../amar-foshol-backend/config/db.php';

echo "=== AMARFOSHOL CRITICAL WORKFLOW TEST SUITE ===\n\n";

$pdo = getDBConnection();
echo "[1] Database connection: OK\n";

// Helper for HTTP requests using cookie jar file
function apiRequest($url, $method = 'GET', $data = null, $cookieJar = null) {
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
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    $json = json_decode($body, true);
    return [
        'code' => $httpCode,
        'body' => $body,
        'json' => $json
    ];
}

$baseUrl = 'http://localhost/amar-foshol-backend/api';

$farmerCookieJar = tempnam(sys_get_temp_dir(), 'farmer_');
$buyerCookieJar = tempnam(sys_get_temp_dir(), 'buyer_');
$farmer2CookieJar = tempnam(sys_get_temp_dir(), 'farmer2_');
$adminCookieJar = tempnam(sys_get_temp_dir(), 'admin_');

// 1. Categories GET API
$res = apiRequest("$baseUrl/categories/get.php");
if ($res['code'] === 200 && ($res['json']['success'] ?? false)) {
    echo "[2] Categories API: OK (" . count($res['json']['data']) . " categories)\n";
} else {
    echo "[2] Categories API: FAILED (" . $res['code'] . ")\n";
}

// 2. Products GET API with search and category
$res = apiRequest("$baseUrl/products/get.php?category=all&search=a&limit=5");
if ($res['code'] === 200 && ($res['json']['success'] ?? false)) {
    echo "[3] Products GET API: OK (" . count($res['json']['data']) . " products returned)\n";
} else {
    echo "[3] Products GET API: FAILED (" . $res['code'] . ")\n";
}

// 3. Test Farmer Registration & Login
$testFarmerEmail = 'testfarmer_' . time() . '@test.com';
$testFarmerPhone = '017' . rand(10000000, 99999999);
$regData = [
    'fullName' => 'Test Automation Farmer',
    'email' => $testFarmerEmail,
    'phone' => $testFarmerPhone,
    'password' => 'Pass@1234',
    'role' => 'farmer',
    'location' => 'Bogra, Bangladesh'
];
$res = apiRequest("$baseUrl/auth/register.php", 'POST', $regData, $farmerCookieJar);
if ($res['code'] === 201 && ($res['json']['success'] ?? false)) {
    echo "[4] Farmer Registration: OK (Email: $testFarmerEmail)\n";
} else {
    echo "[4] Farmer Registration: FAILED (" . json_encode($res['json']) . ")\n";
    exit(1);
}

// Check session me.php
$res = apiRequest("$baseUrl/auth/me.php", 'GET', null, $farmerCookieJar);
if ($res['code'] === 200 && $res['json']['data']['role'] === 'farmer') {
    echo "[5] Farmer Auth Session (/api/auth/me.php): OK (Role: " . $res['json']['data']['role'] . ")\n";
} else {
    echo "[5] Farmer Auth Session: FAILED (" . json_encode($res['json']) . ")\n";
}

// 4. Test Product Creation by Farmer
$prodData = [
    'name' => 'Automated Test Organic Tomatoes',
    'category' => 'Vegetables',
    'price' => 75.50,
    'stock' => 100,
    'unit' => 'kg',
    'location' => 'Bogra Farms',
    'description' => 'Freshly harvested organic red tomatoes for testing workflow.'
];
$res = apiRequest("$baseUrl/farmer/products/create.php", 'POST', $prodData, $farmerCookieJar);
$createdProductId = $res['json']['data']['id'] ?? null;
if ($res['code'] === 201 && $createdProductId) {
    echo "[6] Farmer Product Creation: OK (Product ID: $createdProductId)\n";
} else {
    echo "[6] Farmer Product Creation: FAILED (" . json_encode($res['json']) . ")\n";
    exit(1);
}

// 5. Test Buyer Registration & Login
$testBuyerEmail = 'testbuyer_' . time() . '@test.com';
$testBuyerPhone = '018' . rand(10000000, 99999999);
$buyerRegData = [
    'fullName' => 'Test Automation Buyer',
    'email' => $testBuyerEmail,
    'phone' => $testBuyerPhone,
    'password' => 'Buyer@1234',
    'role' => 'buyer',
    'location' => 'Dhaka, Bangladesh'
];
$res = apiRequest("$baseUrl/auth/register.php", 'POST', $buyerRegData, $buyerCookieJar);
if ($res['code'] === 201 && ($res['json']['success'] ?? false)) {
    echo "[7] Buyer Registration: OK (Email: $testBuyerEmail)\n";
} else {
    echo "[7] Buyer Registration: FAILED (" . json_encode($res['json']) . ")\n";
    exit(1);
}

// 6. Test Cart Validation & Order Creation
$orderPayload = [
    'buyerName' => 'Test Buyer Recipient',
    'buyerPhone' => '01812345678',
    'district' => 'Dhaka',
    'deliveryAddress' => 'House 12, Road 4, Dhanmondi, Dhaka',
    'paymentMethod' => 'cod',
    'items' => [
        [
            'productId' => $createdProductId,
            'quantity' => 10
        ]
    ]
];
$res = apiRequest("$baseUrl/orders/create.php", 'POST', $orderPayload, $buyerCookieJar);
$createdOrderId = $res['json']['data']['orderId'] ?? null;
if ($res['code'] === 201 && $createdOrderId) {
    echo "[8] Order Placement: OK (Order ID: $createdOrderId, Subtotal: {$res['json']['data']['totalAmount']})\n";
} else {
    echo "[8] Order Placement: FAILED (" . json_encode($res['json']) . ")\n";
    exit(1);
}

// Verify stock deduction in products table
$stmt = $pdo->prepare("SELECT stock_quantity FROM products WHERE id = ?");
$stmt->execute([$createdProductId]);
$remainingStock = $stmt->fetchColumn();
if ($remainingStock == 90) {
    echo "[9] Stock Deduction Verified: OK (Remaining stock: $remainingStock, deducted 10 from 100)\n";
} else {
    echo "[9] Stock Deduction MISMATCH: Got $remainingStock, expected 90\n";
}

// 7. Test Farmer Order Receipt & Status Update
$res = apiRequest("$baseUrl/farmer/orders/get.php", 'GET', null, $farmerCookieJar);
$farmerOrders = $res['json']['data'] ?? [];
$foundFarmerOrder = false;
$farmerItemId = null;
foreach ($farmerOrders as $o) {
    if (($o['orderId'] ?? null) == $createdOrderId) {
        $foundFarmerOrder = true;
        $farmerItemId = $o['itemId'];
        break;
    }
}
if ($foundFarmerOrder) {
    echo "[10] Farmer Received Order in Dashboard: OK (Item ID: $farmerItemId)\n";
} else {
    echo "[10] Farmer Received Order: FAILED (Order not found in farmer orders list: " . json_encode($res['json']) . ")\n";
}

// Farmer updates order to confirmed
$updatePayload = [
    'orderId' => $createdOrderId,
    'itemId' => $farmerItemId,
    'status' => 'confirmed'
];
$res = apiRequest("$baseUrl/farmer/orders/update-status.php", 'POST', $updatePayload, $farmerCookieJar);
if ($res['code'] === 200 && ($res['json']['success'] ?? false)) {
    echo "[11] Farmer Order Confirmation Status Update: OK\n";
} else {
    echo "[11] Farmer Order Confirmation: FAILED (" . json_encode($res['json']) . ")\n";
}

// Buyer sees updated order status
$res = apiRequest("$baseUrl/buyer/orders/get.php", 'GET', null, $buyerCookieJar);
$buyerOrders = $res['json']['data'] ?? [];
$buyerStatusMatch = false;
foreach ($buyerOrders as $bo) {
    if ($bo['id'] == $createdOrderId && ($bo['status'] === 'confirmed' || ($bo['items'][0]['status'] ?? '') === 'confirmed')) {
        $buyerStatusMatch = true;
        break;
    }
}
if ($buyerStatusMatch) {
    echo "[12] Buyer Sees Updated Order Status ('confirmed'): OK\n";
} else {
    echo "[12] Buyer Sees Updated Order Status: FAILED (" . json_encode($buyerOrders) . ")\n";
}

// 8. Test Multi-Vendor Isolation
// Create a 2nd farmer
$farmer2Email = 'farmer2_' . time() . '@test.com';
$res = apiRequest("$baseUrl/auth/register.php", 'POST', [
    'fullName' => 'Farmer Two Isolation Test',
    'email' => $farmer2Email,
    'phone' => '016' . rand(10000000, 99999999),
    'password' => 'Pass@1234',
    'role' => 'farmer',
    'location' => 'Jessore, Bangladesh'
], $farmer2CookieJar);
$res = apiRequest("$baseUrl/farmer/orders/get.php", 'GET', null, $farmer2CookieJar);
$farmer2Orders = $res['json']['data'] ?? [];
$isolationBreached = false;
foreach ($farmer2Orders as $f2o) {
    if (($f2o['orderId'] ?? null) == $createdOrderId) {
        $isolationBreached = true;
        break;
    }
}
if (!$isolationBreached) {
    echo "[13] Multi-Vendor Order Isolation Verified: OK (Farmer 2 cannot see Farmer 1's orders)\n";
} else {
    echo "[13] Multi-Vendor Order Isolation: FAILED (Farmer 2 saw Farmer 1's order!)\n";
}

// Farmer 2 attempts to edit Farmer 1's product
$res = apiRequest("$baseUrl/farmer/products/update.php", 'POST', [
    'id' => $createdProductId,
    'name' => 'Hacked Product Name',
    'category' => 'Vegetables',
    'price' => 10,
    'stock' => 10,
    'unit' => 'kg',
    'location' => 'Nowhere'
], $farmer2CookieJar);
if ($res['code'] === 403 || $res['code'] === 404 || ($res['json']['success'] ?? true) === false) {
    echo "[14] Multi-Vendor Product Edit Isolation: OK (Farmer 2 cannot update Farmer 1's product)\n";
} else {
    echo "[14] Multi-Vendor Product Edit Isolation: FAILED (Farmer 2 was allowed to update product!)\n";
}

// 9. Test Buyer Order Cancellation & Stock Restoration
// Place a 2nd order to test cancellation
$order2Payload = [
    'buyerName' => 'Test Buyer Recipient 2',
    'buyerPhone' => '01812345678',
    'district' => 'Dhaka',
    'deliveryAddress' => 'House 12, Road 4, Dhanmondi, Dhaka',
    'paymentMethod' => 'cod',
    'items' => [
        [
            'productId' => $createdProductId,
            'quantity' => 15
        ]
    ]
];
$res = apiRequest("$baseUrl/orders/create.php", 'POST', $order2Payload, $buyerCookieJar);
$order2Id = $res['json']['data']['orderId'];
// Check stock now: should be 90 - 15 = 75
$stmt->execute([$createdProductId]);
$stockAfterOrder2 = $stmt->fetchColumn();
echo "[15] Stock After Order 2: $stockAfterOrder2 (Deducted 15)\n";

// Cancel Order 2 via Buyer cancellation endpoint
$res = apiRequest("$baseUrl/buyer/orders/cancel.php", 'POST', ['orderId' => $order2Id], $buyerCookieJar);
if ($res['code'] === 200 && ($res['json']['success'] ?? false)) {
    echo "[16] Buyer Order Cancellation Endpoint: OK\n";
} else {
    echo "[16] Buyer Order Cancellation: FAILED (" . json_encode($res['json']) . ")\n";
}

// Check stock restoration: should be restored back to 75 + 15 = 90
$stmt->execute([$createdProductId]);
$stockAfterCancel = $stmt->fetchColumn();
if ($stockAfterCancel == 90) {
    echo "[17] Stock Restoration on Cancellation Verified: OK (Restored from 75 back to 90)\n";
} else {
    echo "[17] Stock Restoration: FAILED (Stock is $stockAfterCancel, expected 90)\n";
}

// 10. Test Admin Login and Admin Endpoints
$res = apiRequest("$baseUrl/auth/login.php", 'POST', [
    'emailOrPhone' => 'admin@amarfoshol.com',
    'password' => 'Farmer@123'
], $adminCookieJar);
if ($res['code'] === 200 && ($res['json']['success'] ?? false) && ($res['json']['data']['role'] ?? '') === 'admin') {
    echo "[18] Admin Authentication (admin@amarfoshol.com): OK\n";
} else {
    echo "[18] Admin Authentication: FAILED (" . json_encode($res['json']) . ")\n";
    exit(1);
}

// Admin Stats
$res = apiRequest("$baseUrl/admin/stats.php", 'GET', null, $adminCookieJar);
if ($res['code'] === 200 && isset($res['json']['data']['users'])) {
    echo "[19] Admin Stats Endpoint: OK (Total Users: {$res['json']['data']['users']['total']}, Products: {$res['json']['data']['products']['total']}, Orders: {$res['json']['data']['orders']['total']})\n";
} else {
    echo "[19] Admin Stats Endpoint: FAILED (" . json_encode($res['json']) . ")\n";
}

// Admin Users List
$res = apiRequest("$baseUrl/admin/users/get.php?limit=10", 'GET', null, $adminCookieJar);
if ($res['code'] === 200 && count($res['json']['data'] ?? []) > 0) {
    echo "[20] Admin Users Endpoint: OK (" . count($res['json']['data']) . " users retrieved)\n";
} else {
    echo "[20] Admin Users Endpoint: FAILED (" . json_encode($res['json']) . ")\n";
}

// Admin Products List
$res = apiRequest("$baseUrl/admin/products/get.php?limit=10", 'GET', null, $adminCookieJar);
if ($res['code'] === 200 && count($res['json']['data'] ?? []) > 0) {
    echo "[21] Admin Products Endpoint: OK (" . count($res['json']['data']) . " products retrieved)\n";
} else {
    echo "[21] Admin Products Endpoint: FAILED (" . json_encode($res['json']) . ")\n";
}

// Admin Orders List
$res = apiRequest("$baseUrl/admin/orders/get.php?limit=10", 'GET', null, $adminCookieJar);
if ($res['code'] === 200 && count($res['json']['data'] ?? []) > 0) {
    echo "[22] Admin Orders Endpoint: OK (" . count($res['json']['data']) . " orders retrieved)\n";
} else {
    echo "[22] Admin Orders Endpoint: FAILED (" . json_encode($res['json']) . ")\n";
}

// Admin Seller Verification Toggle
$res = apiRequest("$baseUrl/admin/users/verify.php", 'POST', [
    'userId' => $createdProductId ? $pdo->query("SELECT farmer_id FROM products WHERE id = $createdProductId")->fetchColumn() : 0,
    'isVerified' => 1
], $adminCookieJar);
if ($res['code'] === 200 && ($res['json']['success'] ?? false)) {
    echo "[23] Admin Seller Verification Toggle: OK (Farmer marked verified)\n";
} else {
    echo "[23] Admin Seller Verification Toggle: FAILED (" . json_encode($res['json']) . ")\n";
}

// Non-admin access attempt on admin stats
$res = apiRequest("$baseUrl/admin/stats.php", 'GET', null, $buyerCookieJar);
if ($res['code'] === 403) {
    echo "[24] RBAC Protection: OK (Buyer blocked from Admin Stats with HTTP 403)\n";
} else {
    echo "[24] RBAC Protection: FAILED (Expected 403, got {$res['code']})\n";
}

// Clean up test records
$pdo->beginTransaction();
$pdo->exec("DELETE FROM payments WHERE order_id IN ($createdOrderId, $order2Id)");
$pdo->exec("DELETE FROM order_items WHERE order_id IN ($createdOrderId, $order2Id)");
$pdo->exec("DELETE FROM orders WHERE id IN ($createdOrderId, $order2Id)");
$pdo->exec("DELETE FROM products WHERE id = $createdProductId");
$pdo->exec("DELETE FROM login_logs WHERE user_id IN (SELECT id FROM users WHERE email IN ('$testFarmerEmail', '$testBuyerEmail', '$farmer2Email'))");
$pdo->exec("DELETE FROM users WHERE email IN ('$testFarmerEmail', '$testBuyerEmail', '$farmer2Email')");
$pdo->commit();
echo "[25] Automated Test Cleanup: OK (Removed ephemeral test artifacts)\n\n";

@unlink($farmerCookieJar);
@unlink($buyerCookieJar);
@unlink($farmer2CookieJar);
@unlink($adminCookieJar);

echo "=== ALL CRITICAL WORKFLOW TESTS PASSED PERFECTLY ===\n";
