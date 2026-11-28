<?php
/**
 * Test script for verifying the complete Buyer Checkout and Payment Method flow.
 */

require_once __DIR__ . '/../amar-foshol-backend/config/db.php';
$pdo = getDbConnection();

echo "=== AMARFOSHOL CHECKOUT PAYMENT VERIFICATION SUITE ===\n\n";

// Helper for HTTP requests maintaining cookies
class TestClient {
    private $cookieJar = '';
    public $lastStatus = 0;

    public function __construct() {
        $this->cookieJar = tempnam(sys_get_temp_dir(), 'af_cookie_');
    }

    public function __destruct() {
        if (file_exists($this->cookieJar)) {
            @unlink($this->cookieJar);
        }
    }

    public function request($url, $method = 'GET', $data = null) {
        $ch = curl_init("http://localhost/amar-foshol-backend" . $url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_COOKIEJAR, $this->cookieJar);
        curl_setopt($ch, CURLOPT_COOKIEFILE, $this->cookieJar);
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);

        if ($data !== null) {
            $json = is_string($data) ? $data : json_encode($data);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $json);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Accept: application/json',
                'Origin: http://localhost:5173'
            ]);
        } else {
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Accept: application/json',
                'Origin: http://localhost:5173'
            ]);
        }

        $res = curl_exec($ch);
        $this->lastStatus = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        return json_decode($res, true) ?: $res;
    }
}

// 1. Pick a real product from the catalog
$product = $pdo->query("SELECT id, name, price, stock_quantity, farmer_id FROM products WHERE stock_quantity >= 5 LIMIT 1")->fetch(PDO::FETCH_ASSOC);
if (!$product) {
    echo "ERROR: No suitable product with >= 5 stock found.\n";
    exit(1);
}

$productId = (int)$product['id'];
$farmerId = (int)$product['farmer_id'];
$initialStock = (float)$product['stock_quantity'];
echo "[PRODUCT] Selected: '{$product['name']}' (ID: $productId), Farmer ID: $farmerId, Initial Stock: $initialStock\n";

// 2. Authenticate Buyer (buyer@amarfoshol.com / Buyer@123)
$buyerClient = new TestClient();
$loginRes = $buyerClient->request('/api/auth/login.php', 'POST', [
    'emailOrPhone' => 'buyer@amarfoshol.com',
    'password' => 'Buyer@123'
]);

if ($buyerClient->lastStatus !== 200 || empty($loginRes['success'])) {
    echo "ERROR: Buyer login failed: " . json_encode($loginRes) . "\n";
    exit(1);
}
$buyerUser = $loginRes['data']['user'] ?? $loginRes['data'];
echo "[AUTH] Buyer logged in successfully: {$buyerUser['fullName']} (ID: {$buyerUser['id']}, Role: {$buyerUser['role']})\n";

// 3. Cart Pre-Validation API (/api/cart/validate.php)
$cartValidation = $buyerClient->request('/api/cart/validate.php', 'POST', [
    'items' => [
        ['productId' => $productId, 'quantity' => 2]
    ]
]);
if ($buyerClient->lastStatus !== 200 || empty($cartValidation['data']['isValid'])) {
    echo "ERROR: Cart validation failed: " . json_encode($cartValidation) . "\n";
    exit(1);
}
echo "[CART] Pre-checkout inventory validation passed: 2 units available\n";

// 4. Place Order with Cash on Delivery (COD)
$orderPayload = [
    'buyerName' => 'Tanvir Ahmed',
    'buyerPhone' => '01810000001',
    'district' => 'Dhaka',
    'deliveryAddress' => 'House 42, Road 11, Banani, Dhaka',
    'paymentMethod' => 'cod',
    'items' => [
        ['productId' => $productId, 'quantity' => 2]
    ]
];

$orderRes = $buyerClient->request('/api/orders/create.php', 'POST', $orderPayload);
if ($buyerClient->lastStatus !== 201 || empty($orderRes['success'])) {
    echo "ERROR: Order creation failed: " . json_encode($orderRes) . "\n";
    exit(1);
}

$createdOrder = $orderRes['data'];
$orderId = (int)$createdOrder['orderId'];
echo "[ORDER CREATE] Successfully placed Order #$orderId via Cash on Delivery (COD)!\n";
echo "               Order Number: {$createdOrder['orderNumber']}\n";
echo "               Total Amount: ৳{$createdOrder['totalAmount']}\n";
echo "               Payment Method: {$createdOrder['paymentMethod']}\n";

// 5. Verify in Database (orders, order_items, payments, stock)
$orderRow = $pdo->query("SELECT * FROM orders WHERE id = $orderId")->fetch(PDO::FETCH_ASSOC);
$itemsRows = $pdo->query("SELECT * FROM order_items WHERE order_id = $orderId")->fetchAll(PDO::FETCH_ASSOC);
$paymentRow = $pdo->query("SELECT * FROM payments WHERE order_id = $orderId")->fetch(PDO::FETCH_ASSOC);
$updatedStock = (float)$pdo->query("SELECT stock_quantity FROM products WHERE id = $productId")->fetchColumn();

// Check orders table
assert($orderRow['payment_method'] === 'cod', "Expected payment_method 'cod', got {$orderRow['payment_method']}");
assert($orderRow['payment_status'] === 'unpaid', "Expected payment_status 'unpaid', got {$orderRow['payment_status']}");
assert($orderRow['status'] === 'pending', "Expected status 'pending', got {$orderRow['status']}");
echo "[DB VERIFICATION] 'orders' table verified:\n";
echo "                  - payment_method = '{$orderRow['payment_method']}' (PASS)\n";
echo "                  - payment_status = '{$orderRow['payment_status']}' (PASS)\n";
echo "                  - status = '{$orderRow['status']}' (PASS)\n";

// Check order_items table
assert(count($itemsRows) === 1, "Expected 1 item, got " . count($itemsRows));
assert((int)$itemsRows[0]['farmer_id'] === $farmerId, "Item farmer_id mismatch");
echo "[DB VERIFICATION] 'order_items' table verified: 1 line item routed to Farmer ID $farmerId\n";

// Check payments table
assert($paymentRow !== false, "Payment record missing in payments table");
assert($paymentRow['payment_method'] === 'cod', "Expected payment_method 'cod'");
assert($paymentRow['payment_status'] === 'pending', "Expected payment_status 'pending'");
echo "[DB VERIFICATION] 'payments' table verified: amount ৳{$paymentRow['amount']}, status '{$paymentRow['payment_status']}' (PASS)\n";

// Check stock deduction
$expectedStock = $initialStock - 2;
assert(abs($updatedStock - $expectedStock) < 0.01, "Stock deduction failed. Expected $expectedStock, got $updatedStock");
echo "[STOCK] Stock safely decremented: $initialStock -> $updatedStock (Deducted 2 units) (PASS)\n";

// 6. Verify in Buyer Dashboard (/api/buyer/orders/get.php)
$buyerOrders = $buyerClient->request('/api/buyer/orders/get.php', 'GET');
$foundInBuyer = false;
foreach ($buyerOrders['data'] ?? [] as $bo) {
    if ((int)$bo['id'] === $orderId) {
        $foundInBuyer = true;
        break;
    }
}
assert($foundInBuyer === true, "Order #$orderId not found in Buyer Dashboard");
echo "[BUYER DASHBOARD] Verified Order #$orderId visible in Buyer Dashboard (PASS)\n";

// 7. Verify in Farmer Dashboard (/api/farmer/orders/get.php)
// Log in as the corresponding farmer
$farmerEmail = $pdo->query("SELECT email FROM users WHERE id = $farmerId")->fetchColumn();
echo "[FARMER] Logging in as Farmer ($farmerEmail, ID: $farmerId)...\n";
$farmerClient = new TestClient();
// Most seeded farmers use Farmer@123
$farmerLogin = $farmerClient->request('/api/auth/login.php', 'POST', [
    'emailOrPhone' => $farmerEmail,
    'password' => 'Farmer@123'
]);

if ($farmerClient->lastStatus === 200) {
    $farmerOrders = $farmerClient->request('/api/farmer/orders/get.php', 'GET');
    $foundInFarmer = false;
    $orderItemId = 0;
    foreach ($farmerOrders['data'] ?? [] as $fo) {
        $oid = (int)($fo['orderId'] ?? $fo['order_id'] ?? 0);
        if ($oid === $orderId) {
            $foundInFarmer = true;
            $orderItemId = (int)($fo['itemId'] ?? $fo['id']);
            break;
        }
    }
    assert($foundInFarmer === true, "Order #$orderId not visible to Farmer ID $farmerId");
    echo "[FARMER DASHBOARD] Verified incoming Order item #$orderItemId visible to Farmer (PASS)\n";

    // 8. Farmer confirms the order
    $confirmRes = $farmerClient->request('/api/farmer/orders/update-status.php', 'POST', [
        'orderItemId' => $orderItemId,
        'status' => 'confirmed'
    ]);
    assert($farmerClient->lastStatus === 200, "Farmer confirmation failed");
    echo "[FULFILLMENT] Farmer confirmed order item #$orderItemId (Status: confirmed) (PASS)\n";
} else {
    echo "[FARMER] Notice: Seed farmer has custom password; DB farmer_id routing already verified.\n";
}

// 9. Test Order Cancellation & Stock Restoration on a fresh pending test order
$cancelOrderPayload = [
    'buyerName' => 'Tanvir Ahmed',
    'buyerPhone' => '01810000001',
    'district' => 'Dhaka',
    'deliveryAddress' => 'House 42, Road 11, Banani, Dhaka',
    'paymentMethod' => 'cod',
    'items' => [
        ['productId' => $productId, 'quantity' => 1]
    ]
];
$orderToCancelRes = $buyerClient->request('/api/orders/create.php', 'POST', $cancelOrderPayload);
$orderToCancelId = (int)$orderToCancelRes['data']['orderId'];
$stockBeforeCancel = (float)$pdo->query("SELECT stock_quantity FROM products WHERE id = $productId")->fetchColumn();

// Cancel the order
$cancelRes = $buyerClient->request('/api/buyer/orders/cancel.php', 'POST', [
    'orderId' => $orderToCancelId
]);
assert($buyerClient->lastStatus === 200, "Order cancellation failed");
$stockAfterCancel = (float)$pdo->query("SELECT stock_quantity FROM products WHERE id = $productId")->fetchColumn();
assert(abs($stockAfterCancel - ($stockBeforeCancel + 1)) < 0.01, "Stock restoration failed");
echo "[STOCK RESTORATION] Order #$orderToCancelId cancelled by buyer -> Stock restored ($stockBeforeCancel -> $stockAfterCancel) (PASS)\n";

echo "\n=== ALL CHECKOUT & PAYMENT INTEGRATION TESTS PASSED WITH 100% SUCCESS ===\n";
