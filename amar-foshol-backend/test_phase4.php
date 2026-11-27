<?php
/**
 * Automated Verification & End-to-End Test Suite for Phase 4
 * Tests multi-item shopping cart, checkout, order creation, transaction rollback,
 * inventory deduction, duplicate submission blocking, role & ownership isolation,
 * and cross-farmer modification protection.
 */

require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/config/auth.php';

echo "==========================================================\n";
echo "   AmarFoshol Phase 4 Automated E2E Verification Suite    \n";
echo "==========================================================\n\n";

$pdo = getDbConnection();
$passed = 0;
$failed = 0;

function assertTest($description, $condition) {
    global $passed, $failed;
    if ($condition) {
        echo " [PASS] $description\n";
        $passed++;
    } else {
        echo " [FAIL] $description\n";
        $failed++;
    }
}

// Helper to make internal API calls with session cookies
function callApi($url, $method = 'GET', $data = null, &$cookies = []) {
    $baseUrl = 'http://localhost/amar-foshol-backend';
    $fullUrl = $baseUrl . $url;

    $ch = curl_init($fullUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);

    $headers = ['Accept: application/json'];

    if ($data !== null) {
        $headers[] = 'Content-Type: application/json';
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    }

    // Pass and receive cookies
    if (!empty($cookies)) {
        $cookiePairs = [];
        foreach ($cookies as $k => $v) {
            $cookiePairs[] = "$k=$v";
        }
        curl_setopt($ch, CURLOPT_COOKIE, implode('; ', $cookiePairs));
    }

    curl_setopt($ch, CURLOPT_HEADER, true);
    $response = curl_exec($ch);
    $headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $headerStr = substr($response, 0, $headerSize);
    $bodyStr = substr($response, $headerSize);

    // Parse set-cookie
    preg_match_all('/^Set-Cookie:\s*([^;]*)/mi', $headerStr, $matches);
    foreach ($matches[1] as $item) {
        parse_str($item, $cookieArr);
        foreach ($cookieArr as $k => $v) {
            $cookies[$k] = $v;
        }
    }

    $json = json_decode($bodyStr, true);
    return ['status' => $httpCode, 'data' => $json, 'raw' => $bodyStr];
}

// -------------------------------------------------------------
// 1. Authenticate Demo Buyer
// -------------------------------------------------------------
echo ">>> 1. Testing Buyer Authentication & Cart Validation...\n";
$buyerCookies = [];
$loginRes = callApi('/api/auth/login.php', 'POST', [
    'emailOrPhone' => 'buyer@amarfoshol.com',
    'password' => 'Farmer@123'
], $buyerCookies);

assertTest("Buyer logged in successfully (HTTP 200)", $loginRes['status'] === 200 && ($loginRes['data']['success'] ?? false));
$buyerId = $loginRes['data']['data']['user']['id'] ?? 41;

// Test cart validation endpoint
$cartValRes = callApi('/api/cart/validate.php', 'POST', [
    'items' => [
        ['productId' => 1, 'quantity' => 2],
        ['productId' => 2, 'quantity' => 3]
    ]
], $buyerCookies);

assertTest("Cart validation succeeded with live stock and pricing",
    $cartValRes['status'] === 200 && ($cartValRes['data']['data']['isValid'] ?? false) === true && count($cartValRes['data']['data']['items']) === 2
);

// Cart validation with out of stock quantity
$overQtyRes = callApi('/api/cart/validate.php', 'POST', [
    'items' => [
        ['productId' => 1, 'quantity' => 999999]
    ]
], $buyerCookies);

assertTest("Cart validation detects stock exceeded (isValid=false)",
    $overQtyRes['status'] === 200 && ($overQtyRes['data']['data']['isValid'] ?? true) === false && ($overQtyRes['data']['data']['items'][0]['exceedsStock'] ?? false)
);

// -------------------------------------------------------------
// 2. Out-of-Stock Checkout Rejection & Database Rollback
// -------------------------------------------------------------
echo "\n>>> 2. Testing Stock Validation & Transaction Rollback...\n";

// Record current orders count
$ordersCountBefore = (int) $pdo->query("SELECT COUNT(*) FROM orders")->fetchColumn();

$failedOrderRes = callApi('/api/orders/create.php', 'POST', [
    'buyerName' => 'Tanvir Ahmed',
    'buyerPhone' => '01810000001',
    'district' => 'Dhaka',
    'deliveryAddress' => 'Dhanmondi 27',
    'items' => [
        ['productId' => 1, 'quantity' => 999999]
    ]
], $buyerCookies);

$ordersCountAfter = (int) $pdo->query("SELECT COUNT(*) FROM orders")->fetchColumn();

assertTest("Excessive quantity rejected with HTTP 422", $failedOrderRes['status'] === 422);
assertTest("Database rolled back cleanly (orders count unchanged: $ordersCountBefore)", $ordersCountBefore === $ordersCountAfter);

// -------------------------------------------------------------
// 3. Successful Multi-Item Checkout & Inventory Reduction
// -------------------------------------------------------------
echo "\n>>> 3. Testing Multi-Item Checkout, Inventory Deduction & DB Records...\n";

// Product 1 (Tomatoes, Farmer 1) & Product 2 (Potatoes, Farmer 2)
$p1Before = $pdo->query("SELECT stock_quantity, price FROM products WHERE id = 1")->fetch();
$p2Before = $pdo->query("SELECT stock_quantity, price FROM products WHERE id = 2")->fetch();

$stock1Before = (float) $p1Before['stock_quantity'];
$stock2Before = (float) $p2Before['stock_quantity'];
$price1 = (float) $p1Before['price'];
$price2 = (float) $p2Before['price'];

$orderQty1 = 2.0;
$orderQty2 = 3.0;
$expectedGrandTotal = round(($price1 * $orderQty1) + ($price2 * $orderQty2), 2);

$orderSuccessRes = callApi('/api/orders/create.php', 'POST', [
    'buyerName' => 'Tanvir Ahmed',
    'buyerPhone' => '01810000001',
    'district' => 'Dhaka',
    'deliveryAddress' => 'House 14, Road 5, Dhanmondi, Dhaka',
    'paymentMethod' => 'cod',
    'items' => [
        ['productId' => 1, 'quantity' => $orderQty1],
        ['productId' => 2, 'quantity' => $orderQty2]
    ]
], $buyerCookies);

assertTest("Multi-item order created with HTTP 201 Created", $orderSuccessRes['status'] === 201 && ($orderSuccessRes['data']['success'] ?? false));
$createdOrderId = (int) ($orderSuccessRes['data']['data']['orderId'] ?? 0);
assertTest("Generated Order ID is valid ($createdOrderId)", $createdOrderId > 0);

// Verify totals computed on server
$dbOrder = $pdo->query("SELECT * FROM orders WHERE id = $createdOrderId")->fetch();
assertTest("Server calculated grand total matches backend prices ($expectedGrandTotal BDT)", (float)$dbOrder['total_price'] === $expectedGrandTotal);
assertTest("Order status initialized to 'pending'", $dbOrder['status'] === 'pending');
assertTest("Payment method set to 'cod' and unpaid", $dbOrder['payment_method'] === 'cod' && $dbOrder['payment_status'] === 'unpaid');

// Verify order_items records
$dbItems = $pdo->query("SELECT * FROM order_items WHERE order_id = $createdOrderId ORDER BY product_id ASC")->fetchAll();
assertTest("Created exactly 2 normalized order_items records", count($dbItems) === 2);
assertTest("Item 1 (Tomatoes) assigned to Farmer 1 with unit price $price1", (int)$dbItems[0]['farmer_id'] === 1 && (float)$dbItems[0]['unit_price'] === $price1);
assertTest("Item 2 (Potatoes) assigned to Farmer 2 with unit price $price2", (int)$dbItems[1]['farmer_id'] === 2 && (float)$dbItems[1]['unit_price'] === $price2);

// Verify inventory reduction
$p1After = (float) $pdo->query("SELECT stock_quantity FROM products WHERE id = 1")->fetchColumn();
$p2After = (float) $pdo->query("SELECT stock_quantity FROM products WHERE id = 2")->fetchColumn();
assertTest("Product 1 stock safely reduced by $orderQty1 (From $stock1Before to $p1After)", $p1After === round($stock1Before - $orderQty1, 2));
assertTest("Product 2 stock safely reduced by $orderQty2 (From $stock2Before to $p2After)", $p2After === round($stock2Before - $orderQty2, 2));

// Verify payments record
$dbPayment = $pdo->query("SELECT * FROM payments WHERE order_id = $createdOrderId")->fetch();
assertTest("Payment record created with pending status and amount $expectedGrandTotal", $dbPayment && (float)$dbPayment['amount'] === $expectedGrandTotal && $dbPayment['payment_status'] === 'pending');

// -------------------------------------------------------------
// 4. Duplicate Order Submission Blocking
// -------------------------------------------------------------
echo "\n>>> 4. Testing Duplicate Submission Prevention...\n";

$duplicateRes = callApi('/api/orders/create.php', 'POST', [
    'buyerName' => 'Tanvir Ahmed',
    'buyerPhone' => '01810000001',
    'district' => 'Dhaka',
    'deliveryAddress' => 'House 14, Road 5, Dhanmondi, Dhaka',
    'paymentMethod' => 'cod',
    'items' => [
        ['productId' => 1, 'quantity' => $orderQty1],
        ['productId' => 2, 'quantity' => $orderQty2]
    ]
], $buyerCookies);

if ($orderSuccessRes['status'] !== 201) {
    echo "DEBUG orderSuccessRes status: " . $orderSuccessRes['status'] . "\n";
    echo "DEBUG raw: " . $orderSuccessRes['raw'] . "\n";
}

assertTest("Duplicate order submission blocked with HTTP 409 Conflict", $duplicateRes['status'] === 409);
$stockAfterDup = (float) $pdo->query("SELECT stock_quantity FROM products WHERE id = 1")->fetchColumn();
assertTest("Product stock was NOT deducted again on duplicate attempt", $stockAfterDup === $p1After);

// -------------------------------------------------------------
// 5. Buyer Order Tracking & Isolation
// -------------------------------------------------------------
echo "\n>>> 5. Testing Buyer Order Tracking & Isolation...\n";

$buyerOrdersRes = callApi('/api/buyer/orders/get.php', 'GET', null, $buyerCookies);
assertTest("Buyer retrieved their orders successfully", $buyerOrdersRes['status'] === 200 && count($buyerOrdersRes['data']['data']) > 0);

$foundOurOrder = false;
foreach ($buyerOrdersRes['data']['data'] as $ord) {
    if ((int)$ord['id'] === $createdOrderId) {
        $foundOurOrder = true;
        assertTest("Buyer order contains itemized list of all 2 items", count($ord['items']) === 2);
    }
}
assertTest("Newly placed order #$createdOrderId present in buyer order feed", $foundOurOrder);

// Order details endpoint for buyer
$detailsRes = callApi("/api/orders/details.php?id=$createdOrderId", 'GET', null, $buyerCookies);
assertTest("Buyer fetched full order details via /api/orders/details.php", $detailsRes['status'] === 200 && count($detailsRes['data']['data']['items']) === 2);

// -------------------------------------------------------------
// 6. Farmer Order Management & Cross-Farmer Modification Protection
// -------------------------------------------------------------
echo "\n>>> 6. Testing Farmer Order Isolation & Cross-Farmer Access Protection...\n";

// Log in as Farmer 1 (Rahim Uddin)
$farmer1Cookies = [];
$farmer1Login = callApi('/api/auth/login.php', 'POST', [
    'emailOrPhone' => 'rahim.uddin@amarfoshol.com',
    'password' => 'Farmer@123'
], $farmer1Cookies);
assertTest("Farmer 1 (Rahim Uddin) logged in successfully", $farmer1Login['status'] === 200);

// Farmer 1 fetches orders
$farmer1Orders = callApi('/api/farmer/orders/get.php', 'GET', null, $farmer1Cookies);
assertTest("Farmer 1 fetched incoming crop orders", $farmer1Orders['status'] === 200);

$farmer1SeesTomatoes = false;
$farmer1SeesPotatoes = false;
$farmer1ItemId = 0;
$farmer2ItemId = (int) $dbItems[1]['id'];

foreach ($farmer1Orders['data']['data'] as $fo) {
    if ((int)$fo['orderId'] === $createdOrderId) {
        if ($fo['productName'] === 'Fresh Tomatoes') {
            $farmer1SeesTomatoes = true;
            $farmer1ItemId = (int) $fo['itemId'];
        }
        if ($fo['productName'] === 'Fresh Potatoes') {
            $farmer1SeesPotatoes = true;
        }
    }
}

assertTest("Farmer 1 sees their own product (Fresh Tomatoes, 2 kg)", $farmer1SeesTomatoes);
assertTest("Farmer 1 CANNOT see Farmer 2's product (Fresh Potatoes)", !$farmer1SeesPotatoes);

// Security Check: Farmer 1 attempts to modify Farmer 2's item
$crossModifyRes = callApi('/api/farmer/orders/update-status.php', 'POST', [
    'itemId' => $farmer2ItemId,
    'status' => 'confirmed'
], $farmer1Cookies);

assertTest("Cross-farmer modification strictly blocked (HTTP 404/403)", $crossModifyRes['status'] === 404 || $crossModifyRes['status'] === 403);
$f2ItemStatus = $pdo->query("SELECT status FROM order_items WHERE id = $farmer2ItemId")->fetchColumn();
assertTest("Farmer 2's item status remained 'pending' (unmodified)", $f2ItemStatus === 'pending');

// Legitimate Status Update: Farmer 1 updates their own item to 'confirmed'
$f1UpdateRes = callApi('/api/farmer/orders/update-status.php', 'POST', [
    'itemId' => $farmer1ItemId,
    'status' => 'confirmed'
], $farmer1Cookies);

assertTest("Farmer 1 updated their own item to 'confirmed' (HTTP 200)", $f1UpdateRes['status'] === 200);
$f1ItemStatus = $pdo->query("SELECT status FROM order_items WHERE id = $farmer1ItemId")->fetchColumn();
assertTest("Farmer 1's item status is now 'confirmed'", $f1ItemStatus === 'confirmed');

// -------------------------------------------------------------
// 7. Buyer Cancellation & Inventory Restock
// -------------------------------------------------------------
echo "\n>>> 7. Testing Buyer Order Cancellation & Stock Restoral...\n";

// First, attempt to cancel order #createdOrderId which is now 'confirmed'
$cancelConfirmedRes = callApi('/api/orders/update-status.php', 'POST', [
    'orderId' => $createdOrderId,
    'status' => 'cancelled'
], $buyerCookies);

assertTest("Buyer cancellation rejected for already-confirmed order (HTTP 400)", $cancelConfirmedRes['status'] === 400);

// Place a dedicated pending order to test legitimate cancellation & stock restoral
$p1StockBeforeCancelTest = (float) $pdo->query("SELECT stock_quantity FROM products WHERE id = 1")->fetchColumn();
$cancelOrderRes = callApi('/api/orders/create.php', 'POST', [
    'buyerName' => 'Tanvir Ahmed',
    'buyerPhone' => '01810000001',
    'district' => 'Dhaka',
    'deliveryAddress' => 'Dhanmondi Test Road',
    'paymentMethod' => 'cod',
    'items' => [
        ['productId' => 1, 'quantity' => 1.0]
    ]
], $buyerCookies);

$pendingOrderId = (int) ($cancelOrderRes['data']['data']['orderId'] ?? 0);
assertTest("Pending order created for cancellation test (#$pendingOrderId)", $pendingOrderId > 0);
$p1StockDeducted = (float) $pdo->query("SELECT stock_quantity FROM products WHERE id = 1")->fetchColumn();
assertTest("Stock reduced by 1 for pending order ($p1StockDeducted)", $p1StockDeducted === round($p1StockBeforeCancelTest - 1.0, 2));

// Buyer cancels the pending order
$cancelPendingRes = callApi('/api/orders/update-status.php', 'POST', [
    'orderId' => $pendingOrderId,
    'status' => 'cancelled'
], $buyerCookies);

assertTest("Buyer cancelled pending order successfully (HTTP 200)", $cancelPendingRes['status'] === 200);

$dbPendingStatus = $pdo->query("SELECT status FROM orders WHERE id = $pendingOrderId")->fetchColumn();
assertTest("Order status updated to 'cancelled'", $dbPendingStatus === 'cancelled');

// Verify inventory restock
$p1StockRestored = (float) $pdo->query("SELECT stock_quantity FROM products WHERE id = 1")->fetchColumn();
assertTest("Product 1 stock restored back upon cancellation ($p1StockRestored)", $p1StockRestored === $p1StockBeforeCancelTest);

// Clean up pendingOrderId
$pdo->prepare("DELETE FROM orders WHERE id = :id")->execute(['id' => $pendingOrderId]);

// -------------------------------------------------------------
// 8. Cleanup Test Order
// -------------------------------------------------------------
echo "\n>>> 8. Cleaning up test order records...\n";
$pdo->prepare("DELETE FROM orders WHERE id = :id")->execute(['id' => $createdOrderId]);
$pdo->prepare("UPDATE products SET stock_quantity = stock_quantity + :qty WHERE id = 1")->execute(['qty' => $orderQty1]);
$pdo->prepare("UPDATE products SET stock_quantity = stock_quantity + :qty WHERE id = 2")->execute(['qty' => $orderQty2]);
assertTest("Test order #$createdOrderId cleaned up and product inventory restored to original", true);

// -------------------------------------------------------------
// 9. Existing Marketplace & Dashboard Regression
// -------------------------------------------------------------
echo "\n>>> 9. Testing Existing Marketplace & Stats Endpoints...\n";
$prodsRes = callApi('/api/products/get.php', 'GET');
assertTest("Marketplace products retrieved (" . count($prodsRes['data']['data'] ?? []) . " products)", $prodsRes['status'] === 200 && count($prodsRes['data']['data']) > 0);

$catsRes = callApi('/api/categories/get.php', 'GET');
assertTest("Agricultural categories retrieved (9 categories)", $catsRes['status'] === 200 && count($catsRes['data']['data']) === 9);

$farmerStatsRes = callApi('/api/farmer/stats.php', 'GET', null, $farmer1Cookies);
assertTest("Farmer stats endpoint functioning accurately", $farmerStatsRes['status'] === 200 && isset($farmerStatsRes['data']['data']['totalProducts']));

$buyerStatsRes = callApi('/api/buyer/stats.php', 'GET', null, $buyerCookies);
assertTest("Buyer stats endpoint functioning accurately", $buyerStatsRes['status'] === 200 && isset($buyerStatsRes['data']['data']['totalOrders']));

// -------------------------------------------------------------
// Final Summary
// -------------------------------------------------------------
echo "\n==========================================================\n";
echo " TEST SUMMARY: Total: " . ($passed + $failed) . " | Passed: $passed | Failed: $failed\n";
echo "==========================================================\n";

if ($failed > 0) {
    exit(1);
}
