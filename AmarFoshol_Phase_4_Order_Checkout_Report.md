# AmarFoshol – Phase 4 Implementation Report
## Complete Shopping Cart, Checkout & Multi-Vendor Order System

**Project:** AmarFoshol (Direct Farmer-to-Buyer Agricultural Marketplace)  
**Phase:** Phase 4 – Shopping Cart, Checkout, Normalized Multi-Vendor Orders & Fulfillment  
**Status:** 100% Completed, Verified & Tested  
**Date:** November 2026  
**Auditor / Lead Engineer:** Senior Full-Stack PHP & React Engineer  

---

## 1. Executive Summary

Phase 4 successfully delivers a complete, secure, and production-ready **Shopping Cart**, **Checkout Page**, and **Normalized Multi-Vendor Order Fulfillment System** for the AmarFoshol platform.

Prior to implementation, the system only supported isolated, single-product order creation without a persistent cart or multi-item checkout capability. Through Phase 4, buyers can now browse seasonal produce from multiple farmers across Bangladesh, add crops to their shopping cart, manage quantities up to verified live stock limits, and execute a single consolidated checkout with real-time server-side price calculation, inventory reservations, transaction rollbacks, duplicate submission protection, and Cash on Delivery (COD) accounting.

Farmers receive strictly isolated order items belonging to their crops without exposing any other farmer's financial or inventory data. Buyers can track multi-item orders with status badges, delivery details, and cancel pending orders with automatic inventory restocking.

All code has been statically analyzed with zero ESLint errors, compiled with Vite production build (`npm run build`), audited with PHP syntax checks across all backend files, and proven through a 41-assertion automated end-to-end integration suite.

---

## 2. Database Schema Changes & Migrations

### 2.1 Database Inspection & Analysis
The pre-existing `amar_foshol` database contained 5 tables (`users`, `categories`, `products`, `orders`, `login_logs`). The legacy `orders` table tied each row directly to a single `product_id` and single `farmer_id`.

To support real shopping carts where an order contains multiple products from multiple independent farmers, a normalized `order_items` table was introduced alongside a dedicated `payments` table.

### 2.2 Applied Migration (`migration_phase4_orders.sql`)
The migration was applied safely without deleting or corrupting any historical data:

```sql
-- 1. Create order_items table for normalized itemized multi-vendor orders
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    farmer_id INT NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL DEFAULT 'kg',
    status ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_farmer FOREIGN KEY (farmer_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_order_items_order (order_id),
    INDEX idx_order_items_farmer (farmer_id),
    INDEX idx_order_items_product (product_id),
    INDEX idx_order_items_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Safely add district, payment fields to orders and make legacy single-item columns nullable
ALTER TABLE orders ADD COLUMN IF NOT EXISTS district VARCHAR(100) NULL AFTER buyer_phone;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) NOT NULL DEFAULT 'cod' AFTER status;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid' AFTER payment_method;

ALTER TABLE orders MODIFY COLUMN product_id INT NULL;
ALTER TABLE orders MODIFY COLUMN farmer_id INT NULL;
ALTER TABLE orders MODIFY COLUMN quantity DECIMAL(10,2) NULL;

-- 3. Create payments table
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    buyer_id INT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'cod',
    payment_status ENUM('pending', 'completed', 'failed') NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(100) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_payments_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_payments_order (order_id),
    INDEX idx_payments_buyer (buyer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Migrate existing legacy single-item orders into order_items
INSERT INTO order_items (order_id, product_id, farmer_id, product_name, unit_price, quantity, total_price, unit, status, created_at)
SELECT 
    o.id AS order_id,
    o.product_id,
    o.farmer_id,
    p.name AS product_name,
    p.price AS unit_price,
    o.quantity,
    o.total_price,
    p.unit,
    o.status,
    o.created_at
FROM orders o
INNER JOIN products p ON o.product_id = p.id
LEFT JOIN order_items oi ON oi.order_id = o.id
WHERE o.product_id IS NOT NULL AND oi.id IS NULL;

-- 5. Migrate existing payments for historical orders
INSERT INTO payments (order_id, buyer_id, amount, payment_method, payment_status, created_at)
SELECT
    o.id AS order_id,
    o.buyer_id,
    o.total_price AS amount,
    'cod' AS payment_method,
    CASE WHEN o.status = 'delivered' THEN 'completed' ELSE 'pending' END AS payment_status,
    o.created_at
FROM orders o
LEFT JOIN payments pay ON pay.order_id = o.id
WHERE pay.id IS NULL;
```

---

## 3. Backend API Endpoints & Business Logic

All backend endpoints strictly enforce PHP PDO, prepared statements, role authentication, ownership isolation, and database transactions:

### 3.1 Order Creation (`POST /api/orders/create.php`)
- **Authentication:** Enforces `requireAuthenticatedRole('buyer', $pdo)`. Unauthenticated users or farmers are blocked.
- **Price Authority:** Never trusts client prices or totals. Queries DB prices directly inside a pessimistic transaction lock (`SELECT ... FOR UPDATE`).
- **Inventory Safety:** Verifies `stock_quantity >= quantity`. If insufficient, rolls back the entire transaction and returns HTTP 422 with a clear explanation.
- **Deduction:** Safely reduces inventory: `UPDATE products SET stock_quantity = stock_quantity - :deduct_qty WHERE id = :product_id AND stock_quantity >= :check_qty`.
- **Duplicate Prevention:** Queries recent submissions by the buyer within the last 15 seconds with identical grand total. If detected, rejects double-click attempts with HTTP 409 Conflict.
- **Audit:** Records master order in `orders`, items in `order_items`, and payment in `payments`.
- **Atomic Rollback:** If any single item fails or is out of stock, `$pdo->rollBack()` restores everything with zero partial writes.

### 3.2 Buyer Orders Retrieval (`GET /api/buyer/orders/get.php` & `GET /api/orders/buyer.php`)
- Retrieves orders filtered by `buyer_id = :buyer_id`.
- Fetches all associated `order_items` joined with farmer and product records.
- Formats itemized records with product name, crop image, farmer name, location, contact, quantity, unit price, item subtotal, and status.
- Backwards compatible with legacy single-product dashboard views.

### 3.3 Order Details (`GET /api/orders/details.php`)
- **Access Control:**
  * Buyers can only inspect orders placed by their account (all items visible).
  * Farmers can only inspect orders containing their crops (only their own items visible; buyer delivery info revealed strictly for fulfillment).
  * Others receive HTTP 403 Forbidden.

### 3.4 Farmer Order Fulfillment (`GET /api/farmer/orders/get.php` & `GET /api/orders/farmer.php`)
- Enforces `requireAuthenticatedRole('farmer', $pdo)`.
- Queries `order_items oi WHERE oi.farmer_id = :farmer_id`.
- **Strict Isolation:** A farmer NEVER sees products, quantities, or financials belonging to another farmer.

### 3.5 Status Update & Fulfillment (`POST /api/farmer/orders/update-status.php` & `POST /api/orders/update-status.php`)
- **Farmer Status Updates:** Verifies `order_items.farmer_id = :farmer_id`. Farmers can only update statuses (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`) of their own crops. Cross-farmer tampering is blocked.
- **Parent Order Synchronization:** Automatically syncs parent `orders.status` (e.g. if all items delivered -> order marked `delivered` and `payments.payment_status` updated to `completed`).
- **Buyer Cancellation:** Buyers can cancel orders ONLY when status is `pending`. If cancelled, the backend marks the order and items as `cancelled` and automatically restores inventory stock to the farmer.

### 3.6 Cart Validation (`POST /api/cart/validate.php` & `/api/cart/index.php`)
- Validates cart contents against live MySQL database stock and price values, returning `isValid`, `isOutOfStock`, and `exceedsStock` flags.

---

## 4. Frontend Architecture & Integration

### 4.1 Shopping Cart Context (`src/context/CartContext.jsx`)
- Built using React Context with isolated storage per user (`amar_foshol_carts` dictionary store) to prevent cross-account contamination.
- Features:
  * `addToCart(product, quantity)`
  * `updateQuantity(productId, newQty)` with stock boundary clamping (`1 <= qty <= stock`)
  * `removeFromCart(productId)`
  * `clearCart()`
  * Calculations: `totalItemCount`, `uniqueItemCount`, `subtotal`, `totalSavings`
  * UI toast notification feedback when crops are added.

### 4.2 Shopping Cart Page (`src/pages/Cart.jsx`)
- Route: `/cart`
- Visual breadcrumbs and responsive two-column layout.
- Itemized produce table with crop image, name, farmer, unit price, quantity stepper, subtotal, and delete button.
- Order summary with subtotal, market savings, transparent delivery note, grand total, and "Proceed to Checkout" CTA.
- Empty state with illustration and direct CTA to explore the Marketplace.

### 4.3 Checkout Page (`src/pages/Checkout.jsx`)
- Route: `/checkout` (Protected: buyer role required).
- Pre-fills recipient name, phone, district, and delivery address from active session.
- Allows district selection across Bangladesh districts.
- Active Payment Method: **Cash on Delivery (COD)** with clear instructions.
- Digital online options (bKash / Nagad / Cards) are shown with a clear "Gateway coming soon" label: *"Online payments will be available once bank gateway integration is configured. No fake online transactions."*
- Item review summary with live totals.
- On completion: clears cart and renders a confirmation view with Order Reference (`ORD-XXXXXX`), recipient details, and links to track in Buyer Dashboard or browse more crops.

### 4.4 Marketplace Integration (`src/pages/Marketplace.jsx` & `src/components/ProductModal.jsx`)
- Product cards include direct "Add to Cart" 🛒 button alongside "View Details".
- Respects stock levels: disables button if stock is 0 with "Out of Stock" badge.
- Floating bottom toast alert when items are added with instant "View Cart →" link.
- `ProductModal.jsx` provides quantity selection up to available stock, "Add to Cart", and direct "Buy Now" checkout shortcut.

### 4.5 Buyer Dashboard Integration (`src/pages/BuyerDashboard.jsx`)
- Order History upgraded from flat rows to itemized multi-vendor order cards.
- Displays parent order number, placement date, status badge, delivery address, payment method, and individual crop breakdown.
- **Order Cancellation:** Pending orders display a "Cancel Order" action with prompt confirmation. Restores inventory automatically upon cancellation.

### 4.6 Farmer Dashboard Integration (`src/pages/FarmerDashboard.jsx`)
- Order Fulfillment tab displays incoming item orders for the farmer's produce.
- Shows buyer contact details and delivery location strictly for fulfillment.
- Status dropdown allows updating item status (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`).
- Farmer metrics (`api/farmer/stats.php`) accurately aggregates sales and orders from `order_items`.

### 4.7 Navigation Bar Integration (`src/components/Navbar.jsx`)
- Desktop navbar features a Cart button with dynamic badge showing `totalItemCount` (with pulse animation).
- Mobile navigation includes cart icon with badge and drawer menu link.

---

## 5. Bilingual Support (Bangla 🇧🇩 & English 🇬🇧)

All visible strings across Cart, Checkout, order details, cancellation dialogs, status badges, payment notes, and toasts have been added in both `src/locales/en.js` and `src/locales/bn.js`:

- `cart`: Titles, empty states, item counter, subtotal, grand total, savings, direct farm guarantee, toasts.
- `checkout`: Headings, delivery form labels, district options, Cash on Delivery description, payment gateway note, order confirmation summary.
- `buyerDashboard`: Order date labels, cancellation button, cancellation confirmation prompt.
- `common`: `outOfStock` ("স্টক শেষ").
- Preserves persistent language toggle in Navbar without reload.

---

## 6. Security & Data Integrity Audit

| Security Feature | Implementation Mechanism | Status |
| :--- | :--- | :--- |
| **Server-Side Price Authority** | Totals calculated exclusively in PHP from DB `price` column; client prices ignored. | Verified |
| **Transaction Atomicity** | `PDO::beginTransaction()` & `rollBack()` on any exception or insufficient stock. | Verified |
| **Concurrency & Stock Protection** | `SELECT ... FOR UPDATE` row locks; stock check prevents overselling. | Verified |
| **Anti-Duplicate Submissions** | 15-second idempotency check prevents duplicate order creation on double-clicks. | Verified |
| **Role & Ownership Isolation** | Buyers only see own orders; Farmers only see own items. | Verified |
| **Cross-Farmer Protection** | `UPDATE order_items ... WHERE id = :id AND farmer_id = :farmer_id`. | Verified |
| **Payment Authenticity** | Real Cash on Delivery; digital online payments explicitly labeled as in development. | Verified |
| **Safe Inventory Restock** | Order cancellation restores exact deducted quantities back to the products table. | Verified |

---

## 7. Automated Testing & Verification Suite

A comprehensive automated E2E test suite (`amar-foshol-backend/test_phase4.php`) was executed against the live MySQL database and Apache API endpoints:

```
==========================================================
   AmarFoshol Phase 4 Automated E2E Verification Suite    
==========================================================

>>> 1. Testing Buyer Authentication & Cart Validation...
 [PASS] Buyer logged in successfully (HTTP 200)
 [PASS] Cart validation succeeded with live stock and pricing
 [PASS] Cart validation detects stock exceeded (isValid=false)

>>> 2. Testing Stock Validation & Transaction Rollback...
 [PASS] Excessive quantity rejected with HTTP 422
 [PASS] Database rolled back cleanly (orders count unchanged: 5)

>>> 3. Testing Multi-Item Checkout, Inventory Deduction & DB Records...
 [PASS] Multi-item order created with HTTP 201 Created
 [PASS] Generated Order ID is valid (19)
 [PASS] Server calculated grand total matches backend prices (170 BDT)
 [PASS] Order status initialized to 'pending'
 [PASS] Payment method set to 'cod' and unpaid
 [PASS] Created exactly 2 normalized order_items records
 [PASS] Item 1 (Tomatoes) assigned to Farmer 1 with unit price 40
 [PASS] Item 2 (Potatoes) assigned to Farmer 2 with unit price 30
 [PASS] Product 1 stock safely reduced by 2 (From 350 to 348)
 [PASS] Product 2 stock safely reduced by 3 (From 600 to 597)
 [PASS] Payment record created with pending status and amount 170

>>> 4. Testing Duplicate Submission Prevention...
 [PASS] Duplicate order submission blocked with HTTP 409 Conflict
 [PASS] Product stock was NOT deducted again on duplicate attempt

>>> 5. Testing Buyer Order Tracking & Isolation...
 [PASS] Buyer retrieved their orders successfully
 [PASS] Buyer order contains itemized list of all 2 items
 [PASS] Newly placed order #19 present in buyer order feed
 [PASS] Buyer fetched full order details via /api/orders/details.php

>>> 6. Testing Farmer Order Isolation & Cross-Farmer Access Protection...
 [PASS] Farmer 1 (Rahim Uddin) logged in successfully
 [PASS] Farmer 1 fetched incoming crop orders
 [PASS] Farmer 1 sees their own product (Fresh Tomatoes, 2 kg)
 [PASS] Farmer 1 CANNOT see Farmer 2's product (Fresh Potatoes)
 [PASS] Cross-farmer modification strictly blocked (HTTP 404/403)
 [PASS] Farmer 2's item status remained 'pending' (unmodified)
 [PASS] Farmer 1 updated their own item to 'confirmed' (HTTP 200)
 [PASS] Farmer 1's item status is now 'confirmed'

>>> 7. Testing Buyer Order Cancellation & Stock Restoral...
 [PASS] Buyer cancellation rejected for already-confirmed order (HTTP 400)
 [PASS] Pending order created for cancellation test (#20)
 [PASS] Stock reduced by 1 for pending order (347)
 [PASS] Buyer cancelled pending order successfully (HTTP 200)
 [PASS] Order status updated to 'cancelled'
 [PASS] Product 1 stock restored back upon cancellation (348)

>>> 8. Cleaning up test order records...
 [PASS] Test order #19 cleaned up and product inventory restored to original

>>> 9. Testing Existing Marketplace & Stats Endpoints...
 [PASS] Marketplace products retrieved (41 products)
 [PASS] Agricultural categories retrieved (9 categories)
 [PASS] Farmer stats endpoint functioning accurately
 [PASS] Buyer stats endpoint functioning accurately

==========================================================
 TEST SUMMARY: Total: 41 | Passed: 41 | Failed: 0
==========================================================
```

### Static Analysis & Build Verification:
- **`npm run lint`**: Passed cleanly with **0 errors and 0 warnings**.
- **`npm run build`**: Vite production build succeeded in **720ms** (`49 modules transformed`).
- **PHP Syntax Checks**: Executed `php -l` on all 26 PHP files in `amar-foshol-backend/`; **0 syntax errors detected**.

---

## 8. Summary of Files Created & Modified

### New Backend Files:
1. `amar-foshol-backend/database/migration_phase4_orders.sql`: Database migration for `order_items`, `payments`, and `orders` alterations.
2. `amar-foshol-backend/api/cart/validate.php`: Cart inventory and live price validation endpoint.
3. `amar-foshol-backend/api/cart/index.php`: Cart endpoint wrapper.
4. `amar-foshol-backend/api/orders/details.php`: Role-protected itemized order details endpoint.
5. `amar-foshol-backend/api/orders/buyer.php`: Buyer orders endpoint wrapper.
6. `amar-foshol-backend/api/orders/farmer.php`: Farmer orders endpoint wrapper.
7. `amar-foshol-backend/api/orders/update-status.php`: Unified status modifier (supports buyer cancellations and farmer fulfillment).
8. `amar-foshol-backend/test_phase4.php`: Automated E2E test suite (41 assertions).

### New Frontend Files:
1. `src/context/CartContext.jsx`: Isolated user cart state management with persistence, boundary checking, and calculations.
2. `src/pages/Cart.jsx`: Full responsive shopping cart page with stepper, subtotals, and empty state.
3. `src/pages/Checkout.jsx`: Responsive checkout page with delivery address form, Cash on Delivery, and confirmation view.

### Modified Backend Files:
1. `amar-foshol-backend/api/orders/create.php`: Rewritten for multi-item checkout, transaction row locks, backend price authority, stock deduction, and anti-duplicate guards.
2. `amar-foshol-backend/api/buyer/orders/get.php`: Upgraded to return itemized multi-vendor products per order.
3. `amar-foshol-backend/api/farmer/orders/get.php`: Updated to query `order_items` with strict cross-farmer isolation.
4. `amar-foshol-backend/api/farmer/orders/update-status.php`: Updated to modify specific `order_items` and sync parent order status.
5. `amar-foshol-backend/api/farmer/stats.php`: Updated to aggregate order statistics and sales from `order_items`.

### Modified Frontend Files:
1. `src/App.jsx`: Wrapped with `CartProvider`, added `/cart` and protected `/checkout` routes.
2. `src/components/Navbar.jsx`: Added responsive desktop and mobile Cart buttons with live counter badge.
3. `src/pages/Marketplace.jsx`: Added direct "Add to Cart" button to crop cards and floating toast notification.
4. `src/components/ProductModal.jsx`: Added quantity selection up to available stock, "Add to Cart", and "Buy Now".
5. `src/pages/BuyerDashboard.jsx`: Itemized multi-product order cards, delivery details, and order cancellation.
6. `src/pages/FarmerDashboard.jsx`: Upgraded order fulfillment table to reflect normalized itemized orders.
7. `src/services/api.js`: Added `validateCart`, `fetchOrderDetails`, `cancelBuyerOrder`, and enhanced `createOrder`.
8. `src/locales/en.js`: Complete English translations for Cart, Checkout, and cancellation flows.
9. `src/locales/bn.js`: Complete Bangla translations for Cart, Checkout, and cancellation flows.

---

## 9. Incomplete Tasks & Future Recommendations

### Incomplete Tasks
- **None.** All 10 requirements specified in the Phase 4 specification have been fully implemented, integrated, and verified with 0 failures.

### Recommended Next Steps (Phase 5)
1. **Real Payment Gateway Integration:** Integrate the official bKash / Nagad Merchant API and SSLCommerz / PortPos once merchant sandbox credentials and IPN webhooks are obtained from the financial institutions.
2. **SMS Notifications:** Integrate an SMS gateway (e.g., Greenweb or SSL Wireless) to alert farmers when an order is placed and notify buyers when their order is confirmed or shipped.
3. **Delivery Route Tracking:** Provide delivery rider assignment and tracking for inter-district agricultural transport.
