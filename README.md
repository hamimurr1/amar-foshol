# 🌿 AmarFoshol (আমার ফসল) – Complete Agricultural Marketplace

AmarFoshol is an end-to-end full-stack, multi-vendor agricultural marketplace platform connecting Bangladeshi farmers directly with urban and wholesale buyers. By eliminating predatory middleman markups, the platform ensures fair prices for rural farmers and fresh, high-quality agricultural produce for buyers.

---

## 🌟 Key Features

1. **Role-Based Portals & Access Control:**
   - **Farmers (`farmer`):** Manage crop listings with local image upload or URLs, monitor real-time stock levels, view multi-item incoming orders, update fulfillment statuses (`confirmed`, `shipped`, `delivered`), and track sales revenue.
   - **Buyers (`buyer`):** Browse seasonal harvests, search and filter by category/location/price, add items to cart, checkout with Cash on Delivery (COD) or mobile payments, track order lifecycle, and cancel pending orders with automated stock rollback.
   - **Administrators (`admin`):** Access the executive Admin Portal (`/admin/dashboard`) with real-time platform KPI analytics, user management with search and filters, seller verification badge toggle, global product monitoring, and order lifecycle oversight.

2. **Full Bilingual Support (বাংলা 🇧🇩 / English 🇬🇧):**
   - Seamless, instant translation toggle in Navbar and Mobile drawer.
   - Persistent language selection saved across sessions using React Context and `localStorage`.
   - Comprehensive translation dictionaries covering all 595 keys across all pages, dashboards, modals, validation alerts, and toasts.

3. **Multi-Vendor Stock & Order Engine:**
   - Atomic database transactions (`BEGIN`, `FOR UPDATE`, `COMMIT`, `ROLLBACK`) preventing race conditions and overselling.
   - Granular item-level fulfillment tracking for orders containing products from multiple independent farmers.
   - Multi-vendor isolation guaranteeing farmers only access and modify their own products and sales data.
   - Automatic stock deduction upon order placement and instant stock restoration upon cancellation.

4. **Product & Profile Image Upload System:**
   - Local file uploads supporting **JPG, JPEG, PNG, and WEBP** formats up to 5 MB.
   - Server-side MIME validation (`finfo` & `getimagesize`) with unique, sanitized filenames.
   - Security-hardened upload directories with script execution prevention (`.htaccess`).
   - Reverse-proxied image delivery via Vite (`/uploads` -> Apache backend) and full backward compatibility with external Unsplash URLs.

5. **Security & Session Authentication:**
   - Password hashing with PHP `password_hash()` using `PASSWORD_BCRYPT`.
   - HTTP-only cookie-based sessions with CORS credentials support.
   - Role-based authorization (`requireAuthenticatedRole()`) on all protected endpoints.
   - Audit logging in `login_logs` tracking IP addresses, user agents, timestamps, and login outcomes.

---

## 🏗️ System Architecture & Tech Stack

### Frontend
- **Framework:** React 19 + Vite 8
- **Routing:** React Router DOM 7
- **Styling:** Tailwind CSS 4 + DaisyUI 5
- **Icons & Theme:** Lucide React, Emerald/Green palette (`#41644A`)
- **State & Context:** `AuthContext`, `CartContext`, `LanguageContext`

### Backend
- **Server:** Apache HTTP Server 2.4 (XAMPP)
- **Language:** PHP 8.2+
- **Database Connection:** PDO with prepared statements, strict error handling, and transaction controls
- **Architecture:** Modular RESTful API endpoints returning unified JSON structures (34 PHP backend files)

### Database
- **Engine:** MySQL / MariaDB 10.4+
- **Database Name:** `amar_foshol`
- **Tables (7):** `users`, `categories`, `products`, `orders`, `order_items`, `payments`, `login_logs`

---

## 🗄️ Database Entity Relationship (ER) Diagram

```mermaid
erDiagram
    users ||--o{ products : "farmers sell"
    users ||--o{ orders : "buyers place"
    users ||--o{ login_logs : "records"
    categories ||--o{ products : "classifies"
    orders ||--o{ order_items : "contains"
    orders ||--o{ payments : "settled by"
    products ||--o{ order_items : "purchased in"
    users ||--o{ order_items : "farmer fulfills"

    users {
        int id PK
        string full_name
        string email UK
        string phone MUL
        string password_hash
        enum role "farmer, buyer, admin"
        string district
        string profile_image
        timestamp last_login
        boolean is_verified
        datetime created_at
    }

    categories {
        int id PK
        string name UK
        string icon
        text description
    }

    products {
        int id PK
        int farmer_id FK
        int category_id FK
        string name
        decimal price
        decimal market_price
        decimal stock_quantity
        string unit
        decimal rating
        text description
        string image_url
        datetime created_at
    }

    orders {
        int id PK
        int buyer_id FK
        string buyer_name
        string buyer_phone
        string district
        text delivery_address
        decimal total_price
        enum status "pending, confirmed, shipped, delivered, cancelled"
        string payment_method
        enum payment_status "unpaid, paid"
        datetime created_at
    }

    order_items {
        int id PK
        int order_id FK
        int product_id FK
        int farmer_id FK
        string product_name
        decimal unit_price
        decimal quantity
        decimal total_price
        string unit
        enum status "pending, confirmed, shipped, delivered, cancelled"
        datetime created_at
    }

    payments {
        int id PK
        int order_id FK
        int buyer_id FK
        decimal amount
        string payment_method
        enum payment_status "pending, completed, failed"
        string transaction_id
        datetime created_at
    }

    login_logs {
        int id PK
        int user_id FK
        string identifier
        enum status "success, failed"
        string ip_address
        text user_agent
        datetime login_time
    }
```

---

## 🚀 Installation & Local Setup

### Prerequisites
1. **Node.js** (v18.0.0 or higher) & **npm**
2. **XAMPP** (with Apache and MySQL / MariaDB services)
3. **Git**

### 1. Database Setup
1. Start **Apache** and **MySQL** in XAMPP Control Panel.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`) or MySQL CLI.
3. Import the official submission SQL dump:
   ```bash
   mysql -u root < amar-foshol-backend/database/amar_foshol_submission_dump.sql
   ```
   *(Or import `amar-foshol-backend/database/amar_foshol_submission_dump.sql` directly into phpMyAdmin)*.

### 2. Backend & Uploads Setup
1. Ensure the backend directory is accessible via Apache. In standard XAMPP, create an NTFS Directory Junction or Alias:
   - Target: `C:\amar-foshol\amar-foshol-backend`
   - Junction Path: `C:\xampp\htdocs\amar-foshol-backend`
   - Command:
     ```cmd
     mklink /J "C:\xampp\htdocs\amar-foshol-backend" "C:\amar-foshol\amar-foshol-backend"
     ```
2. Verify upload directories exist and are writable:
   - `amar-foshol-backend/uploads/products/`
   - `amar-foshol-backend/uploads/profiles/`
   *(Both folders contain `.gitkeep` and are protected by `.htaccess` against script execution)*.
3. Configure database credentials in `amar-foshol-backend/config/db.php` if different from default:
   ```php
   $host = getenv('DB_HOST') ?: '127.0.0.1';
   $dbname = getenv('DB_NAME') ?: 'amar_foshol';
   $user = getenv('DB_USER') ?: 'root';
   $password = getenv('DB_PASS') !== false ? getenv('DB_PASS') : '';
   ```

### 3. Frontend Setup
1. In the project root (`C:\amar-foshol`), install frontend dependencies:
   ```bash
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser. All `/api` and `/uploads` requests are automatically reverse-proxied to Apache on port 80.

---

## 🔑 Demo & Test Accounts

All pre-seeded demo accounts are configured with the unified password: **`Farmer@123`** (bcrypt-hashed).

| Role | Name | Email | Password | Primary Portal / Route |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | AmarFoshol Admin | `admin@amarfoshol.com` | `Farmer@123` | `/admin/dashboard` |
| **Farmer (Primary)** | Rahim Uddin | `rahim.uddin@amarfoshol.com` | `Farmer@123` | `/farmer/dashboard` |
| **Farmer (Secondary)** | Karim Mia | `karim.mia@amarfoshol.com` | `Farmer@123` | `/farmer/dashboard` |
| **Buyer (Demo)** | Tanvir Ahmed | `buyer@amarfoshol.com` | `Buyer@123` | `/buyer/dashboard` |

---

## 📡 API Endpoints Reference

### Public Endpoints
- `GET /api/categories/get.php` – Retrieve product categories
- `GET /api/products/get.php` – Search, filter, and paginate catalog

### Authentication Endpoints
- `POST /api/auth/register.php` – Register farmer or buyer with optional profile image
- `POST /api/auth/login.php` – Authenticate user and initiate session, update `last_login`, log in `login_logs`
- `POST /api/auth/logout.php` – Terminate session
- `GET /api/auth/me.php` – Retrieve active authenticated session

### Upload Endpoints (MIME-checked: JPG, JPEG, PNG, WEBP <= 5MB)
- `POST /api/upload/product-image.php` – Upload crop photo (Farmer-only)
- `POST /api/upload/profile-image.php` – Upload avatar photo (Public / Registration)

### Farmer Endpoints (Protected: `farmer`)
- `GET /api/farmer/stats.php` – Farmer KPIs (revenue, products, orders)
- `GET /api/farmer/products/get.php` – Farmer catalog listings
- `POST /api/farmer/products/create.php` – List new agricultural product
- `POST /api/farmer/products/update.php` – Update existing product and image
- `POST /api/farmer/products/delete.php` – Remove product listing
- `GET /api/farmer/orders/get.php` – Orders received for farmer's crops
- `POST /api/farmer/orders/update-status.php` – Update item status (`confirmed`, `shipped`, `delivered`, `cancelled`)

### Buyer Endpoints (Protected: `buyer`)
- `POST /api/cart/validate.php` – Real-time stock and price cart check
- `POST /api/orders/create.php` – Place multi-item checkout order
- `GET /api/buyer/orders/get.php` – Buyer order history & item details
- `POST /api/buyer/orders/cancel.php` – Cancel pending order and restore stock
- `GET /api/buyer/stats.php` – Buyer activity metrics

### Admin Endpoints (Protected: `admin`)
- `GET /api/admin/stats.php` – Platform KPI statistics & breakdown
- `GET /api/admin/users/get.php` – All users with role/verification filters
- `POST /api/admin/users/verify.php` – Toggle seller verification badge
- `GET /api/admin/products/get.php` – Global catalog monitoring
- `GET /api/admin/orders/get.php` – Platform-wide orders and line items

---

## 🛡️ Verification & Test Suite

The repository includes automated end-to-end integration test suites:
- **Critical Workflows:** Run `php scripts/test_critical_workflows.php` (25/25 workflows passed).
- **Database Synchronization:** Run `php scripts/test_db_synchronization.php` (13/13 tests passed).
- **Image Upload System:** Run `php scripts/test_image_upload_features.php` (12/12 tests passed).
- **Image Display & 4 Formats:** Run `php scripts/test_image_display_fix.php` (100% passed across JPG, JPEG, PNG, WEBP with HTTP 200).
- **Bilingual Translation Parity:** Run `node scripts/audit_translations.js` (595/595 keys verified across 30 files).
- **Frontend Quality:** Run `npm run lint` (0 errors) and `npm run build` (successful production bundle).
- **PHP Syntax:** All 34 PHP backend files verified with `php -l`.

---

## 📄 License
This project is developed for academic evaluation and production marketplace demonstration. All rights reserved.
