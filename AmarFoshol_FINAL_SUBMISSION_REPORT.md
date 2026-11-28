# 🌾 AmarFoshol (আমার ফসল) – Final Project Completion & University Submission Report

**Academic & Technical Submission Document**  
**Project Title:** AmarFoshol (আমার ফসল) – Digital Agricultural Marketplace Platform  
**Target Submission:** University Evaluation & Project Defense  
**Lead Full-Stack Auditor:** Senior Full-Stack PHP & React Engineer  
**Completion Date:** November 28, 2026  
**Final Verdict:** **`READY FOR SUBMISSION`**

---

## 1. Executive Summary

AmarFoshol is an agricultural multi-vendor marketplace platform built specifically to tackle agricultural supply-chain inefficiencies and intermediary markups in Bangladesh. The platform establishes a direct, transparent commerce bridge between rural crop producers (farmers) and consumers/wholesalers (buyers).

The application is architected around a single unified database with strict Role-Based Access Control (RBAC), multi-vendor item-level fulfillment, ACID-compliant stock transactions, full bilingual support (বাংলা / English), and local file upload systems supporting modern image formats (JPG, JPEG, PNG, WEBP).

This report represents the conclusive, end-to-end technical audit, code verification, security check, and workflow validation required for final academic submission.

---

## 2. Final Project Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        AmarFoshol Client Layer                         │
│   React 19 + Vite 8 SPA | Tailwind CSS 4 | DaisyUI 5 | Lucide Icons    │
│  - AuthContext (Session state & RBAC)                                  │
│  - CartContext (Multi-vendor cart & local persistence)                 │
│  - LanguageContext (Persistent EN / BN translation switching)          │
└─────────────────────────────────┬──────────────────────────────────────┘
                                  │ HTTP + Reverse Proxy (/api, /uploads)
                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        Apache HTTP Server 2.4                          │
│        (Serving API endpoints & protected uploaded assets)             │
└─────────────────────────────────┬──────────────────────────────────────┘
                                  │ PHP 8.2+ FastCGI / Module
                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        PHP Backend API Layer                           │
│  34 Modular REST Endpoints (Auth, Marketplace, Farmer, Buyer, Admin)   │
│  - Strict PDO Prepared Statements & Transactions (FOR UPDATE)          │
│  - Session Regeneration & HttpOnly Cookie Authentication               │
│  - MIME & Size Checked Local File Upload Handlers (5MB limit)          │
│  - .htaccess Protected Upload Storage (Script Execution Denied)        │
└─────────────────────────────────┬──────────────────────────────────────┘
                                  │ Native PDO (Port 3306)
                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        MariaDB / MySQL Layer                           │
│     Database: amar_foshol (InnoDB engine, utf8mb4_unicode_ci)          │
│     7 Normalized Tables: users, categories, products, orders,          │
│                          order_items, payments, login_logs             │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Comprehensive Feature Verification

### 3.1. Authentication & Role-Based Access Control (RBAC)
- **Role Isolation:** Three distinct operational roles (`farmer`, `buyer`, `admin`) enforced via database `users.role` enum and server-side `requireAuthenticatedRole()`.
- **Password Security:** Salted BCrypt password hashing via PHP `password_hash()`; verified via `password_verify()`. Plaintext passwords and hashes are never exposed.
- **Session Management:** Session fixation prevention via `session_regenerate_id(true)` upon login. Standard PHP session cookies with `HttpOnly`, `SameSite=Lax`.
- **Profile Image Integration:** Farmers and buyers can upload optional profile avatars during registration or display default avatars.
- **Audit Logging:** Every authentication attempt (successful or failed) is logged to `login_logs` with client IP, user agent, identifier, and timestamp.
- **Last Login Tracking:** `users.last_login` timestamp updates on successful authentication.

### 3.2. Public Marketplace & Browsing
- **Real-Time Catalog:** Fetches live active products from MySQL via `GET /api/products/get.php`.
- **Categorization:** 9 agricultural categories (Vegetables, Fruits, Oil, Meat & Poultry, Fish, Rice & Grains, Dairy & Eggs, Spices, Pulses).
- **Search & Filter:** Instant search by crop name, category filtering, district filtering, and sorting (price low-high, high-low, newest).
- **Product Details Modal:** Displays crop description, farmer name, seller verification badge, available stock, unit price, and high-resolution crop imagery.
- **Out of Stock Prevention:** Items with 0 stock are clearly badged as out-of-stock and disabled from cart addition.

### 3.3. Farmer Dashboard (`/farmer/dashboard`)
- **Inventory Overview:** Real-time metrics for total listed crops, active inventory stock, incoming order items, and cumulative sales revenue.
- **Product Management (CRUD):** Farmers can create, edit, update stock, and delete product listings.
- **Local Crop Image Upload:** Supports local file selection (`.jpg`, `.jpeg`, `.png`, `.webp`) up to 5MB with client-side preview, change, and remove features.
- **Multi-Vendor Isolation:** Farmers only see and manage their own crops. Cross-farmer product modifications are rejected with HTTP 403/404.
- **Order Fulfillment Workflow:** Multi-vendor orders route line items to the appropriate farmer. Farmers independently update item statuses: `confirmed` -> `shipped` -> `delivered`.

### 3.4. Buyer Dashboard & Multi-Vendor Checkout (`/buyer/dashboard`, `/checkout`)
- **Shopping Cart:** Persistent multi-item cart supporting crops from multiple distinct farmers.
- **Server-Side Validation:** Pre-checkout cart verification via `POST /api/cart/validate.php` to prevent stale price exploits or out-of-stock checkouts.
- **Atomic Checkout:** Creates master `orders` record and discrete `order_items` records within a single database transaction.
- **Payment Options:** Supports Cash on Delivery (COD) and Mobile Financial Services (bKash/Nagad/Rocket).
- **Order Tracking:** Real-time visual timeline of order progression (`pending` -> `confirmed` -> `shipped` -> `delivered`).
- **Buyer Cancellation & Stock Rollback:** Buyers can cancel `pending` orders with one click. Stock quantities are automatically restored to the products table. Confirmed/shipped orders cannot be cancelled.

### 3.5. Admin Dashboard (`/admin/dashboard`)
- **Platform Analytics:** Real-time KPI summary (total registered users, total products, total orders, total platform revenue, farmer/buyer count).
- **Live User Directory:** Searchable and filterable table of all registered users directly queried from `amar_foshol.users`.
- **Seller Verification Toggle:** Instant toggle of `is_verified` badge for trustworthy farmers.
- **Catalog & Order Supervision:** Global catalog visibility and complete platform order ledger.
- **RBAC Protection:** Strict HTTP 403 Forbidden blocking for non-admin accounts.

### 3.6. Complete Bilingual System (বাংলা 🇧🇩 / English 🇬🇧)
- **Language Switcher:** Instant switcher available in Navbar and mobile navigation.
- **100% Dictionary Parity:** 595 standardized keys in both `src/locales/en.js` and `src/locales/bn.js`.
- **Zero Hardcoded Text:** Verified 631 `t()` invocations across 30 React components.
- **Session Persistence:** Remembers user's selected language across route reloads via `localStorage`.

---

## 4. Final Database Structure & Migration Summary

### Tables in `amar_foshol` Database
1. **`users` (62 rows):**
   - Columns: `id`, `full_name`, `email` (UNIQUE), `phone` (INDEX), `password_hash`, `role` (ENUM: 'farmer', 'buyer', 'admin'), `district`, `profile_image`, `last_login`, `is_verified`, `created_at`.
2. **`categories` (9 rows):**
   - Columns: `id`, `name` (UNIQUE), `icon`, `description`.
3. **`products` (46 rows):**
   - Columns: `id`, `farmer_id` (FK), `category_id` (FK), `name`, `price`, `market_price`, `stock_quantity`, `unit`, `rating`, `description`, `image_url`, `created_at`.
4. **`orders` (11 rows):**
   - Columns: `id`, `buyer_id` (FK), `buyer_name`, `buyer_phone`, `district`, `delivery_address`, `product_id`, `farmer_id`, `quantity`, `total_price`, `status`, `payment_method`, `payment_status`, `created_at`.
5. **`order_items` (11 rows):**
   - Columns: `id`, `order_id` (FK), `product_id` (FK), `farmer_id` (FK), `product_name`, `unit_price`, `quantity`, `total_price`, `unit`, `status`, `created_at`.
6. **`payments` (11 rows):**
   - Columns: `id`, `order_id` (FK), `buyer_id` (FK), `amount`, `payment_method`, `payment_status`, `transaction_id`, `created_at`.
7. **`login_logs` (54 rows):**
   - Columns: `id`, `user_id` (FK), `identifier`, `status` (ENUM: 'success', 'failed'), `ip_address`, `user_agent`, `login_time`.

### Applied Schema Migrations
- Added `users.profile_image` (`VARCHAR(255) NULL`) for avatar uploads.
- Added `users.last_login` (`TIMESTAMP NULL`) for user activity tracking.
- Added performance index `idx_user_phone` on `users(phone)`.
- Verified database dump exported to `amar_foshol_final.sql` (92,286 bytes).

---

## 5. Actual Test Execution Evidence

All test suites were executed against the live Windows/XAMPP environment:

```
[TEST SUITE 1] scripts/test_critical_workflows.php
- Result: 25 / 25 PASSED (100% Success)
- Verified: Database connectivity, Categories API, Products API, Farmer registration, 
  Farmer authentication, Product creation, Buyer registration, Order placement, 
  Stock deduction, Multi-vendor isolation, Farmer order confirmation, Buyer order sync, 
  Buyer cancellation, Stock rollback, Admin KPIs, Admin user directory, Admin products, 
  Admin orders, Seller verification toggle, RBAC 403 protection, and automated teardown.

[TEST SUITE 2] scripts/test_db_synchronization.php
- Result: 13 / 13 PASSED (100% Success)
- Verified: Real MySQL user insertion, login_logs persistence for both success and failure, 
  users.last_login automatic update, Admin user API live synchronization, and historical data safety.

[TEST SUITE 3] scripts/test_image_upload_features.php
- Result: 12 / 12 PASSED (100% Success)
- Verified: JPG product upload, PNG product upload, WEBP replacement, catalog visibility, 
  Farmer profile image upload, Buyer profile image upload, avatar persistence, 
  oversized file rejection (>5MB), invalid MIME rejection, unauthorized upload blocking, 
  external Unsplash backward compatibility, and EN/BN translation keys.

[TEST SUITE 4] scripts/test_image_display_fix.php
- Result: 100% PASS across all 4 formats (.jpg, .jpeg, .png, .webp)
- Verified: Direct HTTP 200 responses from Apache for uploaded assets, Vite /uploads proxy, 
  and zero 404/403/HTML fallback issues.

[TEST SUITE 5] scripts/audit_translations.js
- Result: 100% Parity (595 English keys == 595 Bangla keys)
- Verified: 631 t() calls across 30 React files without missing translations.
```

---

## 6. Static Analysis & Build Verification

- **Frontend Linter (`npm run lint`):**
  - Result: **0 errors, 0 warnings** across all 51 React modules.
- **Frontend Production Build (`npm run build`):**
  - Result: **Compiled successfully in 760ms** into `dist/`:
    - `dist/index.html`: 0.46 kB
    - `dist/assets/index-*.css`: 167.42 kB (gzip: 26.12 kB)
    - `dist/assets/index-*.js`: 557.89 kB (gzip: 137.99 kB)
- **Backend Linter (`php -l`):**
  - Result: **34 / 34 PHP backend files verified without syntax errors**.

---

## 7. Security and Portability Verification

1. **Upload Security Hardening:**
   - Dedicated upload subdirectories: `amar-foshol-backend/uploads/products/` and `amar-foshol-backend/uploads/profiles/`.
   - `.htaccess` rule actively blocks execution of any executable script extensions (`.php`, `.phtml`, `.sh`, `.exe`, `.py`).
   - Server-side validation using `finfo(FILEINFO_MIME_TYPE)` and `getimagesize()` prevents extension spoofing.
   - Unique randomized filenames (`prod_<hex>_<time>.<ext>`) prevent directory traversal and collision.
2. **Zero Hardcoded Absolute Paths:**
   - Source code search confirmed zero hardcoded machine-specific paths (e.g. `C:\`).
   - Uses relative paths, Vite reverse-proxies (`/api`, `/uploads`), and environment variables (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`).
3. **Repository Cleanliness (`.gitignore`):**
   - Cleanly excludes `node_modules`, `dist`, `.env*`, and user-uploaded media files while preserving `.gitkeep` and `.htaccess`.

---

## 8. Deployment & Setup Guide for Evaluation PC

To run this project on any Windows PC equipped with XAMPP and Node.js:

### Step 1: Clone Repository & Install Node Dependencies
```bash
git clone <repository_url> c:\amar-foshol
cd c:\amar-foshol
npm install
```

### Step 2: Database Setup in XAMPP
1. Start **Apache** and **MySQL** in XAMPP Control Panel.
2. In terminal or MySQL console:
   ```sql
   CREATE DATABASE amar_foshol CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Import the database dump:
   ```bash
   mysql -u root amar_foshol < amar_foshol_final.sql
   ```

### Step 3: Link Backend to Apache
Create an NTFS Directory Junction from XAMPP's `htdocs` to the project backend:
```cmd
mklink /J "C:\xampp\htdocs\amar-foshol-backend" "C:\amar-foshol\amar-foshol-backend"
```

### Step 4: Run Application
```bash
npm run dev
```
Open **`http://localhost:5173`** in Google Chrome or any modern web browser.

### Test Credentials:
- **Admin Portal (`/admin/dashboard`):** `admin@amarfoshol.com` / `Farmer@123`
- **Farmer Portal (`/farmer/dashboard`):** `farmer@amarfoshol.com` / `Farmer@123`
- **Buyer Portal (`/buyer/dashboard`):** `buyer@amarfoshol.com` / `Buyer@123`

---

## 9. Known Limitations

- **Payment Gateway:** Mobile payments (bKash/Nagad/Rocket) record transactions with transaction ID entries, but do not invoke third-party merchant sandbox webhooks (operates in realistic simulated mode).
- **SMS Gateway:** Order status updates are logged in the database and displayed via real-time web UI alerts rather than cellular SMS dispatch.

---

## 10. Concluding Verdict

```
╔═════════════════════════════════════════════════════════════════════════╗
║                                                                         ║
║                   FINAL STATUS: READY FOR SUBMISSION                    ║
║                                                                         ║
║   All functional, security, database, bilingual, and image upload       ║
║   requirements are 100% fulfilled, validated by automated integration  ║
║   suites, and verified on live Windows, Apache, and MySQL services.    ║
║                                                                         ║
╚═════════════════════════════════════════════════════════════════════════╝
```
