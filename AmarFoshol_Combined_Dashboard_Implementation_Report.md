# AmarFoshol – Combined Farmer & Buyer Dashboard Implementation Report

**Project Name:** AmarFoshol (Direct Farmer-to-Buyer Agricultural Marketplace)  
**Implementation Phase:** Combined Farmer & Buyer Dashboard  
**Status:** Completed & 100% Verified  
**Date:** November 2026  
**Auditor / Lead Full-Stack Developer:** Senior Full-Stack PHP & React Engineer  

---

## 1. Executive Summary

This phase delivered a full-featured, secure, and production-ready **Farmer Dashboard** and **Buyer Dashboard** for the **AmarFoshol** platform. The implementation adheres strictly to the actual MySQL database schema, preserves all existing features (including the Marketplace, registration, authentication, and bilingual translation system), and introduces role-based access control with live database statistics.

In addition, an automated **Login Tracking & Audit Logging** mechanism was deployed to capture successful and failed login attempts without compromising user security or storing passwords.

All features were verified with automated end-to-end integration tests, static code analysis (`npm run lint`), Vite production build compilation, and PHP syntax audits.

---

## 2. Database Schema Findings & Migrations

### 2.1 Database Schema Inspection
A thorough inspection of the active MySQL database (`amar_foshol`) revealed four pre-existing tables:

1. **`users`**:
   - `id`: INT(11) AUTO_INCREMENT PRIMARY KEY
   - `full_name`: VARCHAR(100) NOT NULL
   - `email`: VARCHAR(100) UNIQUE NOT NULL
   - `phone`: VARCHAR(20) NOT NULL
   - `password_hash`: VARCHAR(255) NOT NULL
   - `role`: ENUM('farmer', 'buyer', 'admin') DEFAULT 'buyer' NOT NULL
   - `district`: VARCHAR(50) NULL
   - `is_verified`: TINYINT(1) DEFAULT 0 NOT NULL
   - `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP

2. **`products`**:
   - `id`: INT(11) AUTO_INCREMENT PRIMARY KEY
   - `farmer_id`: INT(11) NOT NULL (FK -> `users.id` ON DELETE CASCADE)
   - `category_id`: INT(11) NOT NULL (FK -> `categories.id` ON DELETE CASCADE)
   - `name`: VARCHAR(150) NOT NULL
   - `price`: DECIMAL(10,2) NOT NULL
   - `market_price`: DECIMAL(10,2) NOT NULL
   - `stock_quantity`: DECIMAL(10,2) NOT NULL
   - `unit`: VARCHAR(20) DEFAULT 'kg' NOT NULL
   - `rating`: DECIMAL(2,1) DEFAULT 5.0 NOT NULL
   - `description`: TEXT NULL
   - `image_url`: VARCHAR(255) NULL
   - `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP

3. **`orders`**:
   - `id`: INT(11) AUTO_INCREMENT PRIMARY KEY
   - `buyer_id`: INT(11) NULL (FK -> `users.id` ON DELETE SET NULL)
   - `buyer_name`: VARCHAR(100) NOT NULL
   - `buyer_phone`: VARCHAR(20) NOT NULL
   - `delivery_address`: TEXT NULL
   - `product_id`: INT(11) NOT NULL (FK -> `products.id` ON DELETE CASCADE)
   - `farmer_id`: INT(11) NOT NULL (FK -> `users.id` ON DELETE CASCADE)
   - `quantity`: DECIMAL(10,2) NOT NULL
   - `total_price`: DECIMAL(10,2) NOT NULL
   - `status`: ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending' NOT NULL
   - `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP

4. **`categories`**:
   - `id`: INT(11) AUTO_INCREMENT PRIMARY KEY
   - `name`: VARCHAR(50) UNIQUE NOT NULL
   - `icon`: VARCHAR(10) NULL
   - `description`: TEXT NULL

### 2.2 Database Migration: `login_logs`
As required, login history was not previously stored. A safe, non-destructive migration was applied to create the `login_logs` table:

```sql
CREATE TABLE IF NOT EXISTS `amar_foshol`.`login_logs` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `user_id` INT(11) DEFAULT NULL,
  `identifier` VARCHAR(100) DEFAULT NULL,
  `status` ENUM('success', 'failed') NOT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `user_agent` TEXT DEFAULT NULL,
  `login_time` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_login_logs_user` (`user_id`),
  KEY `idx_login_logs_time` (`login_time`),
  CONSTRAINT `fk_login_logs_user` FOREIGN KEY (`user_id`) REFERENCES `amar_foshol`.`users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Security Highlights:**
- **Zero Sensitive Data:** Neither passwords nor password hashes are stored.
- **Foreign Key Integrity:** Tied to `users.id` with `ON DELETE SET NULL`, preserving historical audit logs even if a user account is removed.
- **Fail-Safe Logging:** Logging errors never interrupt legitimate login flows.

---

## 3. User Role & Authentication Tracking

1. **Role Verification:** The existing `role` column in `users` (`farmer`, `buyer`, `admin`) is utilized across all queries.
2. **Server-Side Session Authority:** The backend NEVER trusts a role or user ID submitted by the frontend client. All endpoints call `requireAuthenticatedRole($role, $pdo)` which resolves the user ID directly from `$_SESSION['user_id']`.
3. **Audit Logging Integration (`api/auth/login.php`)**:
   - Successful logins call `recordLoginAttempt($pdo, $user['id'], $emailOrPhone, 'success')`.
   - Failed logins (invalid password or unknown identifier) call `recordLoginAttempt($pdo, $user ? $user['id'] : null, $emailOrPhone, 'failed')`.
4. **Post-Login Role Redirection:**
   - Farmer → `/farmer/dashboard`
   - Buyer → `/buyer/dashboard`
   - Preserves intended destination if the user originally attempted to visit a protected route.

---

## 4. Farmer Dashboard Implementation

### 4.1 Route & Access Control
- **Path:** `/farmer/dashboard`
- **Protection:** `<ProtectedRoute allowedRoles={['farmer']}>` in React and `requireAuthenticatedRole('farmer')` in PHP.

### 4.2 Dashboard Features (`src/pages/FarmerDashboard.jsx`)
1. **Live Summary Cards (Real MySQL Data):**
   - **Total Products:** Total crop listings owned by the logged-in farmer.
   - **Available in Stock:** Crops with `stock_quantity > 0`.
   - **Out of Stock:** Crops with `stock_quantity <= 0`.
   - **Orders Received:** Total purchase orders placed for this farmer's products.
   - **Pending Orders:** Orders awaiting confirmation or fulfillment.
   - **Delivered Orders:** Successfully fulfilled orders.
   - **Total Sales:** Aggregated sum of `total_price` for valid orders (`confirmed`, `shipped`, `delivered`).
2. **Product Inventory Management:**
   - Table view with crop image, category icon, price, retail reference price, stock, and status.
   - Search filter across own crops.
   - **Quick Stock Toggle:** One-click toggle between In Stock (50 units) and Out of Stock (0 units).
   - **Add Crop Modal:** Integrated with `AddProductModal.jsx`, auto-populates farmer name and district, sets category, price, and stock.
   - **Edit Crop Modal:** Reuses `AddProductModal.jsx` with pre-filled product details.
   - **Delete Crop:** Allows farmer to delete only their own crops with confirmation.
   - **Ownership Isolation:** SQL queries enforce `WHERE id = :id AND farmer_id = :farmer_id`. Attempts by other farmers or buyers to update/delete return HTTP `404/403`.
3. **Order Fulfillment Management:**
   - Table view displaying Buyer Name, Contact Phone, Delivery Address, Product Name, Quantity, Total Amount, Order Date, and Fulfillment Status.
   - Filter orders by status: `All`, `pending`, `confirmed`, `shipped`, `delivered`, `cancelled`.
   - **Live Status Update:** Dropdown selector allows the farmer to update the fulfillment stage (`pending` → `confirmed` → `shipped` → `delivered` → `cancelled`).

---

## 5. Buyer Dashboard Implementation

### 5.1 Route & Access Control
- **Path:** `/buyer/dashboard`
- **Protection:** `<ProtectedRoute allowedRoles={['buyer']}>` in React and `requireAuthenticatedRole('buyer')` in PHP.

### 5.2 Dashboard Features (`src/pages/BuyerDashboard.jsx`)
1. **Live Summary Cards:**
   - **Total Spent:** Aggregated sum of `total_price` for active purchases.
   - **Pending Orders:** Orders awaiting farmer confirmation.
   - **Completed Orders:** Delivered produce orders.
   - **Cancelled Orders:** Cancelled orders count.
2. **Order History Table:**
   - Displays Product Name, Crop Image, Farmer Name, Farmer District, Farmer Phone Number, Quantity, Total Price, Delivery Address, and Order Date.
   - Filter by status (`All`, `pending`, `confirmed`, `shipped`, `delivered`, `cancelled`).
   - Empty state with a direct CTA to explore the Marketplace.
   - **Ownership Isolation:** Enforces `WHERE o.buyer_id = :buyer_id`. A buyer cannot view another buyer's orders.
3. **Account Profile Tab:**
   - Displays verified buyer account details: Full Name, Email Address, Contact Phone, Delivery District, Role badge, and Member Since timestamp.
4. **Live Order Placement Integration (`src/components/ProductModal.jsx`):**
   - Connected Marketplace ordering modal directly to `POST /api/orders/create.php`.
   - Pre-fills buyer name, phone, and district for authenticated buyers.
   - Inserts real records into the `orders` table, reflecting instantly in both the Buyer Dashboard and Farmer Dashboard.

---

## 6. Bilingual Support (Bangla 🇧🇩 / English 🇬🇧)

All newly created UI elements, status badges, statistics, table headers, forms, error alerts, and empty states are translated in `src/locales/en.js` and `src/locales/bn.js`.

### Translation Dictionary Coverage:
- **`farmerDashboard`:** Titles, tabs, metrics, product columns, action buttons, order columns, status badges (`অপেক্ষমাণ`, `নিশ্চিত`, `প্রেরিত`, `ডেলিভারি সম্পন্ন`, `বাতিল`).
- **`buyerDashboard`:** Titles, tabs, purchase metrics, order columns, profile labels (`পুরো নাম`, `ইমেইল`, `ফোন`, `জেলা`, `অ্যাকাউন্টের ধরন`).
- **`navbar`:** Localized dashboard links (`👨‍🌾 কৃষক ড্যাশবোর্ড`, `🛒 ক্রেতা ড্যাশবোর্ড`).
- The persistent language switcher in the Navbar dynamically updates text across all views without requiring a page refresh.

---

## 7. Complete API Catalog

| HTTP Method | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/farmer/stats.php` | Farmer Session | Computes live metrics for the authenticated farmer. |
| `GET` | `/api/farmer/products/get.php` | Farmer Session | Fetches products owned by the farmer with optional search. |
| `POST` | `/api/farmer/products/create.php` | Farmer Session | Lists a new crop under the authenticated farmer's account. |
| `POST` | `/api/farmer/products/update.php` | Farmer Session | Updates an existing crop listing owned by the farmer. |
| `POST` | `/api/farmer/products/delete.php` | Farmer Session | Deletes a crop listing owned by the farmer. |
| `GET` | `/api/farmer/orders/get.php` | Farmer Session | Retrieves customer orders placed for the farmer's crops. |
| `POST` | `/api/farmer/orders/update-status.php` | Farmer Session | Updates the status of an incoming customer order. |
| `GET` | `/api/buyer/stats.php` | Buyer Session | Computes purchase statistics for the authenticated buyer. |
| `GET` | `/api/buyer/orders/get.php` | Buyer Session | Fetches order history for the authenticated buyer. |
| `POST` | `/api/orders/create.php` | Public / Buyer | Places a live produce order into MySQL `orders` table. |
| `POST` | `/api/auth/login.php` | Public | Authenticates user and logs event to `login_logs`. |
| `GET` | `/api/auth/me.php` | Session | Validates active session and retrieves user profile. |
| `POST` | `/api/auth/logout.php` | Session | Destroys active session and invalidates cookie. |

---

## 8. Summary of Files Created & Modified

### New Backend Files:
1. `amar-foshol-backend/database/migration_login_logs.sql`: Database migration for login auditing.
2. `amar-foshol-backend/api/farmer/stats.php`: Farmer metrics endpoint.
3. `amar-foshol-backend/api/farmer/products/get.php`: Farmer inventory retrieval.
4. `amar-foshol-backend/api/farmer/products/create.php`: Farmer crop creation.
5. `amar-foshol-backend/api/farmer/products/update.php`: Farmer crop update.
6. `amar-foshol-backend/api/farmer/products/delete.php`: Farmer crop deletion.
7. `amar-foshol-backend/api/farmer/orders/get.php`: Farmer orders retrieval.
8. `amar-foshol-backend/api/farmer/orders/update-status.php`: Farmer order status modifier.
9. `amar-foshol-backend/api/buyer/stats.php`: Buyer purchase statistics.
10. `amar-foshol-backend/api/buyer/orders/get.php`: Buyer order history retrieval.
11. `amar-foshol-backend/api/orders/create.php`: Live marketplace order creation.

### New Frontend Files:
1. `src/pages/FarmerDashboard.jsx`: Farmer management dashboard with tabs, stats, inventory, and orders.
2. `src/pages/BuyerDashboard.jsx`: Buyer dashboard with tabs, purchase stats, orders, and profile.

### Modified Files:
1. `amar-foshol-backend/config/auth.php`: Added `requireAuthenticatedRole()` and `recordLoginAttempt()`.
2. `amar-foshol-backend/api/auth/login.php`: Integrated `recordLoginAttempt()` for both success and failure states.
3. `src/services/api.js`: Added 9 new API client functions for farmer, buyer, and order endpoints.
4. `src/components/AddProductModal.jsx`: Upgraded to handle both creation and editing with natural prop resets.
5. `src/components/ProductModal.jsx`: Integrated `placeOrder()` API for live order creation.
6. `src/components/Navbar.jsx`: Added role-specific dashboard navigation and mobile drawer links.
7. `src/pages/Login.jsx`: Integrated role-based redirects (`/farmer/dashboard` vs `/buyer/dashboard`).
8. `src/App.jsx`: Registered `/farmer/dashboard`, `/buyer/dashboard`, and `/dashboard` redirect routes.
9. `src/locales/en.js`: Complete English translations for dashboard, orders, and products.
10. `src/locales/bn.js`: Complete Bangla translations for dashboard, orders, and products.

---

## 9. Automated Testing & Verification Results

An automated end-to-end PowerShell integration suite was executed against the live local environment. All tests passed with zero failures:

```
==========================================================
  AmarFoshol Combined Dashboards End-to-End Verification  
==========================================================

>>> 1. Testing Login Tracking & Audit Logging...
 [PASS] Failed login returned 401 Unauthorized
 [PASS] Failed login logged with status='failed'
 [PASS] Farmer Rahim Uddin logged in successfully
 [PASS] Successful login logged with status='success'
 [PASS] login_logs contains NO password or hash columns

>>> 2. Testing Farmer Role Authorization & Dashboard APIs...
 [PASS] Farmer Stats returned real metrics (Products: 1, Sales: 0)
 [PASS] Farmer fetched their own products (Found 1 items)
 [PASS] Farmer blocked from Buyer Stats with 403 Forbidden

>>> 3. Testing Farmer Product Management CRUD & Ownership Protection...
 [PASS] Farmer created new crop listing with ID: 42
 [PASS] Farmer successfully updated their own product
 [PASS] Cross-farmer modification blocked with 404/403
 [PASS] Farmer deleted their test crop listing

>>> 4. Testing Buyer Login, Dashboard & Order History...
 [PASS] Buyer Tanvir Ahmed logged in successfully
 [PASS] Buyer Stats returned real order count (1) and total spent (200)
 [PASS] Buyer fetched order history (1 orders found)
 [PASS] Order contains farmer details (Rahim Uddin)
 [PASS] Buyer blocked from Farmer Stats with 403 Forbidden

>>> 5. Testing Live Order Creation & Status Update Flow...
 [PASS] Buyer successfully placed order #5 (Total: 120 BDT)
 [PASS] Farmer 1 sees the newly placed order in their order feed
 [PASS] Farmer 1 updated order status to 'confirmed'
 [PASS] Buyer sees real-time updated status 'confirmed'
 [CLEANUP] Test order #5 removed from database

>>> 6. Testing Unauthenticated Request Rejection...
 [PASS] Unauthenticated access rejected with 401 Unauthorized
 [PASS] Unauthenticated access rejected with 401 Unauthorized

==========================================================
 ALL TEST SUITES PASSED PERFECTLY (0 ERRORS)! 
==========================================================
```

### Static Analysis & Build Verification:
- **`npm run lint`**: Passed cleanly with **0 errors and 0 warnings**.
- **`npm run build`**: Vite production build succeeded in **681ms** (`46 modules transformed`).
- **PHP Syntax Checks**: Executed `php -l` on all 19 PHP files in `amar-foshol-backend/`; **0 syntax errors detected**.

---

## 10. Incomplete Features or Known Limitations

There are **no incomplete features or failed tests** for this phase. Both the Farmer Dashboard and Buyer Dashboard are fully functional, integrated with real database records, protected by role-based session authorization, and supported by full bilingual translation.
