<?php
/**
 * AmarFoshol - End-to-End Image Upload & Profile Photo Automated Test Suite
 * Tests all 12 specified criteria:
 * 1. Farmer adds a product with a JPG image.
 * 2. Farmer adds a product with a PNG image.
 * 3. Farmer edits a product and replaces its image.
 * 4. Buyer sees the uploaded product image.
 * 5. Farmer registration with a profile image.
 * 6. Buyer registration with a profile image.
 * 7. Registration without a profile image.
 * 8. Uploaded profile image appears after login.
 * 9. Invalid file extension and oversized file are rejected.
 * 10. Unauthorized product image upload is rejected.
 * 11. Existing products with external image URLs still work.
 * 12. EN/BN language switching works for all new UI.
 */

error_reporting(E_ALL);
ini_set('display_errors', '1');

require_once __DIR__ . '/../amar-foshol-backend/config/db.php';

echo "=== AMARFOSHOL IMAGE UPLOAD & PROFILE PHOTO TEST SUITE ===\n\n";

$baseUrl = 'http://localhost/amar-foshol-backend/api';
$pdo = getDbConnection();

// Create valid sample binary image files without requiring GD extension
function createDummyImage($type) {
    $tempFile = tempnam(sys_get_temp_dir(), 'test_img_') . '.' . $type;
    
    if ($type === 'png') {
        // Minimal valid 1x1 PNG binary
        $pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        file_put_contents($tempFile, base64_decode($pngBase64));
    } elseif ($type === 'jpg' || $type === 'jpeg') {
        // Minimal valid 1x1 JPEG binary
        $jpgHex = 'ffd8ffe000104a46494600010101004800480000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc0000b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffda0008010100003f007f00ffd9';
        file_put_contents($tempFile, hex2bin($jpgHex));
    } elseif ($type === 'webp') {
        // Minimal valid 1x1 WEBP binary
        $webpBase64 = 'UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
        file_put_contents($tempFile, base64_decode($webpBase64));
    }
    
    return $tempFile;
}

function curlRequest($url, $method = 'GET', $data = null, $cookieJar = null, $isMultipart = false) {
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

    if ($cookieJar) {
        curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieJar);
        curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieJar);
    }

    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        if ($isMultipart) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
            // Let cURL set multipart boundary
        } elseif ($data) {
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

$farmerCookieJar = tempnam(sys_get_temp_dir(), 'farm_cook_');
$buyerCookieJar = tempnam(sys_get_temp_dir(), 'buy_cook_');

// Prepare Farmer account for product uploads
$farmerEmail = 'farmer_uploader_' . time() . '@test.com';
$farmerPhone = '017' . rand(10000000, 99999999);
$res = curlRequest("$baseUrl/auth/register.php", 'POST', [
    'fullName' => 'Master Farmer Uploader',
    'email' => $farmerEmail,
    'phone' => $farmerPhone,
    'password' => 'Farmer@123',
    'role' => 'farmer',
    'district' => 'Dinajpur'
], $farmerCookieJar);

if ($res['code'] !== 201) {
    echo "FAILED: Could not register test farmer.\n";
    exit(1);
}
echo "[SETUP] Registered & logged in Test Farmer: $farmerEmail\n";

// TEST 1: Farmer uploads product with JPG image
$jpgFile = createDummyImage('jpg');
$postFields = [
    'image' => new CURLFile($jpgFile, 'image/jpeg', 'fresh_potato.jpg')
];
$uploadRes = curlRequest("$baseUrl/upload/product-image.php", 'POST', $postFields, $farmerCookieJar, true);
@unlink($jpgFile);

if ($uploadRes['code'] === 200 && !empty($uploadRes['json']['data']['imageUrl'])) {
    $jpgProdPath = $uploadRes['json']['data']['imageUrl'];
    echo "[TEST 1] Farmer adds JPG product image: PASS (Saved: $jpgProdPath)\n";
} else {
    echo "[TEST 1] Farmer adds JPG product image: FAIL (" . json_encode($uploadRes['json']) . ")\n";
    exit(1);
}

// Create product in DB using this uploaded image
$prodRes1 = curlRequest("$baseUrl/farmer/products/create.php", 'POST', [
    'name' => 'Dinajpur Organic Potatoes',
    'category' => 'Vegetables',
    'price' => 38.00,
    'stock' => 120,
    'unit' => 'kg',
    'image' => $jpgProdPath,
    'description' => 'Freshly harvested organic potatoes with uploaded JPG photo.'
], $farmerCookieJar);
$productId1 = $prodRes1['json']['data']['id'] ?? null;
if ($prodRes1['code'] === 201 && $productId1) {
    echo "         Product created in catalog with ID: $productId1\n";
} else {
    echo "         FAIL to create product with JPG image.\n";
    exit(1);
}

// TEST 2: Farmer adds product with PNG image
$pngFile = createDummyImage('png');
$postFields = [
    'image' => new CURLFile($pngFile, 'image/png', 'sweet_mango.png')
];
$uploadRes2 = curlRequest("$baseUrl/upload/product-image.php", 'POST', $postFields, $farmerCookieJar, true);
@unlink($pngFile);

if ($uploadRes2['code'] === 200 && !empty($uploadRes2['json']['data']['imageUrl'])) {
    $pngProdPath = $uploadRes2['json']['data']['imageUrl'];
    echo "[TEST 2] Farmer adds PNG product image: PASS (Saved: $pngProdPath)\n";
} else {
    echo "[TEST 2] Farmer adds PNG product image: FAIL (" . json_encode($uploadRes2['json']) . ")\n";
    exit(1);
}

// TEST 3: Farmer edits product and replaces its image
$webpFile = createDummyImage('webp');
$postFields = [
    'image' => new CURLFile($webpFile, 'image/webp', 'replacement_potato.webp')
];
$uploadRes3 = curlRequest("$baseUrl/upload/product-image.php", 'POST', $postFields, $farmerCookieJar, true);
@unlink($webpFile);

$replacedImagePath = $uploadRes3['json']['data']['imageUrl'];
$editRes = curlRequest("$baseUrl/farmer/products/update.php", 'POST', [
    'id' => $productId1,
    'name' => 'Dinajpur Premium Organic Potatoes (Updated)',
    'category' => 'Vegetables',
    'price' => 42.00,
    'stock' => 150,
    'unit' => 'kg',
    'image' => $replacedImagePath,
    'description' => 'Updated product with brand new WEBP image replacement.'
], $farmerCookieJar);

if ($editRes['code'] === 200 && ($editRes['json']['success'] ?? false)) {
    // Verify in DB that image_url updated
    $stmt = $pdo->prepare("SELECT image_url FROM products WHERE id = ?");
    $stmt->execute([$productId1]);
    $dbImg = $stmt->fetchColumn();
    if ($dbImg === $replacedImagePath) {
        echo "[TEST 3] Farmer edits product and replaces image: PASS (DB updated to: $dbImg)\n";
    } else {
        echo "[TEST 3] Farmer edits product: FAIL (DB image mismatch: got $dbImg, expected $replacedImagePath)\n";
        exit(1);
    }
} else {
    echo "[TEST 3] Farmer edits product: FAIL (" . json_encode($editRes['json']) . ")\n";
    exit(1);
}

// TEST 4: Buyer sees the uploaded product image in marketplace
$marketRes = curlRequest("$baseUrl/products/get.php?search=Dinajpur");
$foundMarketProduct = false;
foreach ($marketRes['json']['data'] ?? [] as $mp) {
    if ($mp['id'] == $productId1 && $mp['image'] === $replacedImagePath) {
        $foundMarketProduct = true;
        break;
    }
}
if ($foundMarketProduct) {
    echo "[TEST 4] Buyer sees uploaded product image in Marketplace: PASS\n";
} else {
    echo "[TEST 4] Buyer sees uploaded product image: FAIL (Product or image not found in marketplace listing)\n";
    exit(1);
}

// TEST 5: Farmer registration with a profile image
$farmerProfImg = createDummyImage('jpg');
$profUploadRes = curlRequest("$baseUrl/upload/profile-image.php", 'POST', [
    'photo' => new CURLFile($farmerProfImg, 'image/jpeg', 'farmer_avatar.jpg')
], null, true);
@unlink($farmerProfImg);
$farmerUploadedPhoto = $profUploadRes['json']['data']['profileImage'] ?? '';

$fEmail2 = 'farmer_profile_' . time() . '@test.com';
$fPhone2 = '017' . rand(10000000, 99999999);
$f2CookieJar = tempnam(sys_get_temp_dir(), 'f2_cook_');
$regFarmer2Res = curlRequest("$baseUrl/auth/register.php", 'POST', [
    'fullName' => 'Farmer With Profile Photo',
    'email' => $fEmail2,
    'phone' => $fPhone2,
    'password' => 'Pass@123',
    'role' => 'farmer',
    'district' => 'Rangpur',
    'profileImage' => $farmerUploadedPhoto
], $f2CookieJar);

if ($regFarmer2Res['code'] === 201 && ($regFarmer2Res['json']['data']['profileImage'] ?? '') === $farmerUploadedPhoto) {
    echo "[TEST 5] Farmer registration with profile image: PASS (Avatar: $farmerUploadedPhoto)\n";
} else {
    echo "[TEST 5] Farmer registration with profile image: FAIL (" . json_encode($regFarmer2Res['json']) . ")\n";
    exit(1);
}

// TEST 6: Buyer registration with a profile image
$buyerProfImg = createDummyImage('png');
$bProfUploadRes = curlRequest("$baseUrl/upload/profile-image.php", 'POST', [
    'photo' => new CURLFile($buyerProfImg, 'image/png', 'buyer_avatar.png')
], null, true);
@unlink($buyerProfImg);
$buyerUploadedPhoto = $bProfUploadRes['json']['data']['profileImage'] ?? '';

$bEmail2 = 'buyer_profile_' . time() . '@test.com';
$bPhone2 = '018' . rand(10000000, 99999999);
$b2CookieJar = tempnam(sys_get_temp_dir(), 'b2_cook_');
$regBuyer2Res = curlRequest("$baseUrl/auth/register.php", 'POST', [
    'fullName' => 'Buyer With Profile Photo',
    'email' => $bEmail2,
    'phone' => $bPhone2,
    'password' => 'Buyer@123',
    'role' => 'buyer',
    'district' => 'Dhaka',
    'profileImage' => $buyerUploadedPhoto
], $b2CookieJar);

if ($regBuyer2Res['code'] === 201 && ($regBuyer2Res['json']['data']['profileImage'] ?? '') === $buyerUploadedPhoto) {
    echo "[TEST 6] Buyer registration with profile image: PASS (Avatar: $buyerUploadedPhoto)\n";
} else {
    echo "[TEST 6] Buyer registration with profile image: FAIL (" . json_encode($regBuyer2Res['json']) . ")\n";
    exit(1);
}

// TEST 7: Registration without a profile image (keeps null, falls back to default avatar)
$bEmail3 = 'buyer_no_photo_' . time() . '@test.com';
$bPhone3 = '018' . rand(10000000, 99999999);
$b3CookieJar = tempnam(sys_get_temp_dir(), 'b3_cook_');
$regBuyer3Res = curlRequest("$baseUrl/auth/register.php", 'POST', [
    'fullName' => 'Buyer Without Photo',
    'email' => $bEmail3,
    'phone' => $bPhone3,
    'password' => 'Buyer@123',
    'role' => 'buyer',
    'district' => 'Chattogram'
], $b3CookieJar);

if ($regBuyer3Res['code'] === 201 && empty($regBuyer3Res['json']['data']['profileImage'])) {
    echo "[TEST 7] Registration without profile image: PASS (profileImage is null/empty)\n";
} else {
    echo "[TEST 7] Registration without profile image: FAIL\n";
    exit(1);
}

// TEST 8: Uploaded profile image appears after login and in me.php
$loginRes = curlRequest("$baseUrl/auth/login.php", 'POST', [
    'emailOrPhone' => $fEmail2,
    'password' => 'Pass@123'
], $f2CookieJar);

$meRes = curlRequest("$baseUrl/auth/me.php", 'GET', null, $f2CookieJar);
if ($loginRes['code'] === 200 && ($meRes['json']['data']['profileImage'] ?? '') === $farmerUploadedPhoto) {
    echo "[TEST 8] Profile image persists and returns on login / me.php: PASS\n";
} else {
    echo "[TEST 8] Profile image after login: FAIL (" . json_encode($meRes['json']) . ")\n";
    exit(1);
}

// TEST 9: Invalid file extension and oversized file rejected
// 9a. Text/PHP disguised file
$fakeFile = tempnam(sys_get_temp_dir(), 'fake_') . '.php';
file_put_contents($fakeFile, "<?php echo 'malicious'; ?>");
$fakeRes = curlRequest("$baseUrl/upload/product-image.php", 'POST', [
    'image' => new CURLFile($fakeFile, 'text/plain', 'hack.php')
], $farmerCookieJar, true);
@unlink($fakeFile);

// 9b. Oversized file (> 5 MB)
$largeFile = tempnam(sys_get_temp_dir(), 'large_') . '.jpg';
$fp = fopen($largeFile, 'w');
fseek($fp, (5 * 1024 * 1024) + 1024); // 5 MB + 1 KB
fwrite($fp, '0');
fclose($fp);
$largeRes = curlRequest("$baseUrl/upload/product-image.php", 'POST', [
    'image' => new CURLFile($largeFile, 'image/jpeg', 'huge.jpg')
], $farmerCookieJar, true);
@unlink($largeFile);

if ($fakeRes['code'] === 422 && $largeRes['code'] === 422) {
    echo "[TEST 9] Invalid MIME type and >5MB oversized file rejected: PASS (Both returned HTTP 422)\n";
} else {
    echo "[TEST 9] Rejection of invalid/oversized file: FAIL (Fake: {$fakeRes['code']}, Large: {$largeRes['code']})\n";
    exit(1);
}

// TEST 10: Unauthorized product image upload rejected
$anonCookieJar = tempnam(sys_get_temp_dir(), 'anon_');
$dummyJpg = createDummyImage('jpg');
$unauthRes = curlRequest("$baseUrl/upload/product-image.php", 'POST', [
    'image' => new CURLFile($dummyJpg, 'image/jpeg', 'unauth.jpg')
], $anonCookieJar, true);
@unlink($dummyJpg);

if ($unauthRes['code'] === 401 || $unauthRes['code'] === 403) {
    echo "[TEST 10] Unauthorized product image upload rejected: PASS (HTTP {$unauthRes['code']})\n";
} else {
    echo "[TEST 10] Unauthorized product image upload: FAIL (Expected 401/403, got {$unauthRes['code']})\n";
    exit(1);
}

// TEST 11: Existing products with external image URLs still work
$extProdRes = curlRequest("$baseUrl/farmer/products/create.php", 'POST', [
    'name' => 'Legacy URL Crop Test',
    'category' => 'Fruits',
    'price' => 120.00,
    'stock' => 50,
    'unit' => 'kg',
    'image' => 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=600&q=80',
    'description' => 'Product using backward compatible external image URL.'
], $farmerCookieJar);
$extProdId = $extProdRes['json']['data']['id'] ?? null;

$marketExtRes = curlRequest("$baseUrl/products/get.php?search=Legacy");
$extFound = false;
foreach ($marketExtRes['json']['data'] ?? [] as $p) {
    if ($p['id'] == $extProdId && str_starts_with($p['image'], 'https://')) {
        $extFound = true;
        break;
    }
}
if ($extFound) {
    echo "[TEST 11] Backward compatibility with external image URLs: PASS\n";
} else {
    echo "[TEST 11] External image backward compatibility: FAIL\n";
    exit(1);
}

// TEST 12: EN/BN language switching translations check
$enFile = file_get_contents(dirname(__DIR__) . '/src/locales/en.js');
$bnFile = file_get_contents(dirname(__DIR__) . '/src/locales/bn.js');
$keysToCheck = ['chooseImage', 'changeImage', 'removeImage', 'supportFormats', 'errorSize', 'errorType', 'productImage', 'profilePhoto', 'chooseProfilePhoto'];
$allKeysFound = true;
foreach ($keysToCheck as $k) {
    if (!str_contains($enFile, $k) || !str_contains($bnFile, $k)) {
        $allKeysFound = false;
        echo "Missing translation key in EN or BN: $k\n";
        break;
    }
}
if ($allKeysFound) {
    echo "[TEST 12] EN/BN translation dictionaries verified: PASS (All keys present in en.js and bn.js)\n";
} else {
    echo "[TEST 12] EN/BN translation keys: FAIL\n";
    exit(1);
}

// Cleanup test records
$pdo->beginTransaction();
$pdo->exec("DELETE FROM products WHERE id IN ($productId1, $extProdId)");
$pdo->exec("DELETE FROM login_logs WHERE user_id IN (SELECT id FROM users WHERE email IN ('$farmerEmail', '$fEmail2', '$bEmail2', '$bEmail3'))");
$pdo->exec("DELETE FROM users WHERE email IN ('$farmerEmail', '$fEmail2', '$bEmail2', '$bEmail3')");
$pdo->commit();

@unlink($farmerCookieJar);
@unlink($buyerCookieJar);
@unlink($f2CookieJar);
@unlink($b2CookieJar);
@unlink($b3CookieJar);
@unlink($anonCookieJar);

echo "\n=== ALL 12 IMAGE UPLOAD & PROFILE PHOTO TESTS PASSED PERFECTLY ===\n";
