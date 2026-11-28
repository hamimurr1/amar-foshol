<?php
/**
 * Test script to verify JPG, JPEG, PNG, and WEBP uploads and HTTP 200 serving
 */

error_reporting(E_ALL);
ini_set('display_errors', '1');

require_once __DIR__ . '/../amar-foshol-backend/config/db.php';

echo "=== AMARFOSHOL IMAGE DISPLAY & 4-FORMAT VERIFICATION SUITE ===\n\n";

$baseUrl = 'http://localhost/amar-foshol-backend/api';
$backendRoot = 'http://localhost/amar-foshol-backend';
$pdo = getDbConnection();

function createFormatDummyImage($format) {
    $tempFile = tempnam(sys_get_temp_dir(), 'test_img_') . '.' . $format;
    
    if ($format === 'png') {
        $pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        file_put_contents($tempFile, base64_decode($pngBase64));
    } elseif ($format === 'jpg' || $format === 'jpeg') {
        $jpgHex = 'ffd8ffe000104a46494600010101004800480000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc0000b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffda0008010100003f007f00ffd9';
        file_put_contents($tempFile, hex2bin($jpgHex));
    } elseif ($format === 'webp') {
        $webpBase64 = 'UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
        file_put_contents($tempFile, base64_decode($webpBase64));
    }
    
    return $tempFile;
}

function curlReq($url, $method = 'GET', $data = null, $cookieJar = null, $isMultipart = false) {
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

$farmerCookieJar = tempnam(sys_get_temp_dir(), 'f_img_');

// 1. Authenticate as Admin (role: admin) or register a dedicated farmer
$fEmail = 'test_farmer_fmt_' . time() . '@test.com';
$fPhone = '017' . rand(10000000, 99999999);
$regRes = curlReq("$baseUrl/auth/register.php", 'POST', [
    'fullName' => 'Format Tester Farmer',
    'email' => $fEmail,
    'phone' => $fPhone,
    'password' => 'Farmer@123',
    'role' => 'farmer',
    'district' => 'Bogra'
], $farmerCookieJar);

if ($regRes['code'] !== 201) {
    echo "FAILED to register test farmer (" . json_encode($regRes['json']) . ").\n";
    exit(1);
}
$farmerUserId = $regRes['json']['data']['id'];
echo "[SETUP] Registered & Logged in as Farmer ($fEmail, ID: $farmerUserId)\n\n";

$formats = ['jpg', 'jpeg', 'png', 'webp'];
$createdProductIds = [];

foreach ($formats as $fmt) {
    $filePath = createFormatDummyImage($fmt);
    $mime = ($fmt === 'png') ? 'image/png' : (($fmt === 'webp') ? 'image/webp' : 'image/jpeg');
    
    $postFields = [
        'image' => new CURLFile($filePath, $mime, "test_sample.{$fmt}")
    ];
    
    $uploadRes = curlReq("$baseUrl/upload/product-image.php", 'POST', $postFields, $farmerCookieJar, true);
    @unlink($filePath);
    
    if ($uploadRes['code'] === 200 && !empty($uploadRes['json']['data']['imageUrl'])) {
        $relPath = $uploadRes['json']['data']['imageUrl'];
        echo "[UPLOAD] Uploaded .{$fmt} image: PASS -> {$relPath}\n";
        
        // Test direct HTTP 200 serving from Apache
        $fullUrl = "{$backendRoot}/{$relPath}";
        $ch = curl_init($fullUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_NOBODY, true);
        curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
        curl_close($ch);
        
        if ($httpCode === 200 && str_starts_with($contentType, 'image/')) {
            echo "         HTTP 200 OK from Apache ($contentType)\n";
        } else {
            echo "         FAIL: HTTP {$httpCode} ($contentType) from {$fullUrl}\n";
            exit(1);
        }
        
        // Save product in DB
        $prodRes = curlReq("$baseUrl/farmer/products/create.php", 'POST', [
            'name' => "Verified Produce {$fmt}",
            'category' => 'Vegetables',
            'price' => 50.00,
            'stock' => 100,
            'unit' => 'kg',
            'image' => $relPath,
            'description' => "Test product for format {$fmt}"
        ], $farmerCookieJar);
        
        if ($prodRes['code'] === 201) {
            $pId = $prodRes['json']['data']['id'];
            $createdProductIds[] = $pId;
            echo "         Catalog Product Created with ID: {$pId}\n";
        } else {
            echo "         FAIL to create product for format {$fmt}\n";
            exit(1);
        }
    } else {
        echo "[UPLOAD] Uploaded .{$fmt} image: FAIL (" . json_encode($uploadRes['json']) . ")\n";
        exit(1);
    }
    echo "\n";
}

// Verify Marketplace returns these products
$marketRes = curlReq("$baseUrl/products/get.php?search=Verified+Produce");
$foundCount = 0;
foreach ($marketRes['json']['data'] ?? [] as $mp) {
    if (in_array($mp['id'], $createdProductIds)) {
        $foundCount++;
        echo "[MARKETPLACE] Product ID {$mp['id']} found with image: {$mp['image']}\n";
    }
}
if ($foundCount === 4) {
    echo "[MARKETPLACE] All 4 format products verified in marketplace: PASS\n\n";
} else {
    echo "[MARKETPLACE] Missing products in marketplace: Found {$foundCount}/4\n";
    exit(1);
}

// Verify External Unsplash URL
$extRes = curlReq("$baseUrl/products/get.php?search=Automated+Test+Organic+Tomatoes");
$extFound = false;
foreach ($extRes['json']['data'] ?? [] as $ep) {
    if (str_starts_with($ep['image'], 'https://images.unsplash.com')) {
        $extFound = true;
        echo "[EXTERNAL URL] External Unsplash image verified: PASS -> {$ep['image']}\n\n";
        break;
    }
}
if (!$extFound) {
    echo "[EXTERNAL URL] External Unsplash test: FAIL\n";
    exit(1);
}

// Cleanup created test products and test user
$idList = implode(',', $createdProductIds);
$pdo->exec("DELETE FROM products WHERE id IN ($idList)");
$pdo->exec("DELETE FROM login_logs WHERE user_id = $farmerUserId");
$pdo->exec("DELETE FROM users WHERE id = $farmerUserId");
echo "[CLEANUP] Deleted test products: $idList and test farmer ID: $farmerUserId\n";

@unlink($farmerCookieJar);

echo "=== ALL IMAGE DISPLAY & FORMAT TESTS COMPLETED WITH 100% SUCCESS ===\n";
