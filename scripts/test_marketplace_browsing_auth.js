// scripts/test_marketplace_browsing_auth.js
// Tests logged-out and logged-in marketplace browsing and authentication behavior

import assert from "node:assert";
import process from "node:process";

const BACKEND_BASE = "http://127.0.0.1/amar-foshol-backend";

async function run() {
  console.log("=== TESTING MARKETPLACE BROWSING & AUTH BEHAVIOR ===\n");

  // 1. Logged-out GET /api/auth/me.php -> Expect 401 Unauthorized
  try {
    const res = await fetch(`${BACKEND_BASE}/api/auth/me.php`);
    console.log(`[1] Logged-out GET /api/auth/me.php -> Status: ${res.status}`);
    assert.strictEqual(res.status, 401, "Logged-out request to /api/auth/me.php must return 401");
    const json = await res.json();
    assert.strictEqual(json.authenticated, false);
    console.log("✓ Expected 401 received: Visitor is correctly identified as unauthenticated.");
  } catch (err) {
    console.error("Failed connecting to /api/auth/me.php:", err.message);
    process.exit(1);
  }

  // 2. Logged-out GET /api/categories/get.php -> Expect 200 OK
  {
    const res = await fetch(`${BACKEND_BASE}/api/categories/get.php`);
    console.log(`[2] Logged-out GET /api/categories/get.php -> Status: ${res.status}`);
    assert.strictEqual(res.status, 200, "Categories API must be public and return 200");
    const json = await res.json();
    assert(Array.isArray(json.data) && json.data.length >= 9, "Should return at least 9 categories");
    console.log(`✓ Categories loaded for guest visitor (${json.data.length} categories).`);
  }

  // 3. Logged-out GET /api/products/get.php -> Expect 200 OK
  {
    const res = await fetch(`${BACKEND_BASE}/api/products/get.php`);
    console.log(`[3] Logged-out GET /api/products/get.php -> Status: ${res.status}`);
    assert.strictEqual(res.status, 200, "Products API must be public and return 200");
    const json = await res.json();
    assert(Array.isArray(json.data) && json.data.length > 0, "Should return agricultural catalog");
    console.log(`✓ Products loaded for guest visitor (${json.data.length} products).`);
  }

  // 4. Logged-in browsing: Login as buyer and verify session
  const buyerLoginRes = await fetch(`${BACKEND_BASE}/api/auth/login.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      emailOrPhone: "buyer@amarfoshol.com",
      password: "Buyer@123",
    }),
  });
  console.log(`[4] POST /api/auth/login.php (Buyer) -> Status: ${buyerLoginRes.status}`);
  const buyerLoginJson = await buyerLoginRes.json();
  assert.strictEqual(buyerLoginRes.status, 200, "Buyer login must succeed with 200 OK");
  const buyerSetCookies = typeof buyerLoginRes.headers.getSetCookie === "function" 
    ? buyerLoginRes.headers.getSetCookie() 
    : [buyerLoginRes.headers.get("set-cookie") || ""];
  const buyerCookieHeader = buyerSetCookies[buyerSetCookies.length - 1].split(";")[0];
  assert.strictEqual(buyerLoginJson.data.role, "buyer");
  console.log(`✓ Buyer logged in: ${buyerLoginJson.data.fullName} (${buyerLoginJson.data.role}).`);

  // 5. Authenticated GET /api/auth/me.php for Buyer -> Expect 200 OK
  const buyerMeRes = await fetch(`${BACKEND_BASE}/api/auth/me.php`, {
    headers: { Cookie: buyerCookieHeader },
  });
  console.log(`[5] Authenticated GET /api/auth/me.php (Buyer) -> Status: ${buyerMeRes.status}`);
  assert.strictEqual(buyerMeRes.status, 200, "Authenticated buyer must get 200 OK");
  const buyerMeJson = await buyerMeRes.json();
  assert.strictEqual(buyerMeJson.authenticated, true);
  assert.strictEqual(buyerMeJson.data.email, "buyer@amarfoshol.com");
  console.log(`✓ Active session confirmed for ${buyerMeJson.data.fullName}.`);

  // 6. Logged-in browsing: Login as farmer and verify session
  const farmerLoginRes = await fetch(`${BACKEND_BASE}/api/auth/login.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      emailOrPhone: "rahim.uddin@amarfoshol.com",
      password: "Farmer@123",
    }),
  });
  console.log(`[6] POST /api/auth/login.php (Farmer) -> Status: ${farmerLoginRes.status}`);
  const farmerLoginJson = await farmerLoginRes.json();
  assert.strictEqual(farmerLoginRes.status, 200, "Farmer login must succeed with 200 OK");
  const farmerSetCookies = typeof farmerLoginRes.headers.getSetCookie === "function" 
    ? farmerLoginRes.headers.getSetCookie() 
    : [farmerLoginRes.headers.get("set-cookie") || ""];
  const farmerCookieHeader = farmerSetCookies[farmerSetCookies.length - 1].split(";")[0];
  assert.strictEqual(farmerLoginJson.data.role, "farmer");
  console.log(`✓ Farmer logged in: ${farmerLoginJson.data.fullName} (${farmerLoginJson.data.role}).`);

  // 7. Authenticated GET /api/auth/me.php for Farmer -> Expect 200 OK
  const farmerMeRes = await fetch(`${BACKEND_BASE}/api/auth/me.php`, {
    headers: { Cookie: farmerCookieHeader },
  });
  console.log(`[7] Authenticated GET /api/auth/me.php (Farmer) -> Status: ${farmerMeRes.status}`);
  assert.strictEqual(farmerMeRes.status, 200, "Authenticated farmer must get 200 OK");
  const farmerMeJson = await farmerMeRes.json();
  assert.strictEqual(farmerMeJson.authenticated, true);
  assert.strictEqual(farmerMeJson.data.email, "rahim.uddin@amarfoshol.com");
  console.log(`✓ Active session confirmed for ${farmerMeJson.data.fullName}.`);

  console.log("\nALL MARKETPLACE BROWSING & AUTH TESTS PASSED (100%)!");
}

run();
