# 🌿 AmarFoshol (আমার ফসল) – Complete Agricultural Marketplace

AmarFoshol is a full-stack, multi-vendor agricultural marketplace platform connecting Bangladeshi farmers directly with urban and wholesale buyers. By eliminating predatory middleman markups, the platform ensures fair prices for rural farmers and fresh, high-quality agricultural produce for buyers.

---

## 🌟 Key Features

1. **Role-Based Portals & Access Control:**
   - **Farmers (`farmer`):** Manage crop listings (CRUD), monitor real-time stock levels, view multi-item incoming orders, update fulfillment statuses (`confirmed`, `shipped`, `delivered`), and track revenue.
   - **Buyers (`buyer`):** Browse seasonal harvests, search and filter by category/location/price, add items to cart, checkout with Cash on Delivery (COD) or mobile payments, track order lifecycle, and cancel pending orders with automated stock rollback.
   - **Administrators (`admin`):** Access the executive Admin Portal (`/admin/dashboard`) with platform KPI analytics, user management, seller verification toggle, global product monitoring, and order lifecycle oversight.

2. **Full Bilingual Support (বাংলা 🇧🇩 / English 🇬🇧):**
   - Seamless, instant translation toggle in Navbar and Mobile drawer.
   - Persistent language selection saved across sessions using React Context and `localStorage`.
   - Comprehensive translation dictionaries covering all pages, dashboards, modals, validation alerts, and toasts.

3. **Multi-Vendor Stock & Order Engine:**
   - Atomic database transactions (`BEGIN`, `FOR UPDATE`, `COMMIT`, `ROLLBACK`) preventing race conditions and overselling.
   - Granular item-level fulfillment tracking for orders containing products from multiple independent farmers.
   - Multi-vendor isolation guaranteeing farmers only access and modify their own products and sales data.
   - Automatic stock deduction upon order placement and instant stock restoration upon cancellation.

4. **Security & Session Authentication:**
   - Password hashing with PHP `password_hash()` using `PASSWORD_BCRYPT`.
   - HTTP-only cookie-based sessions with CORS credentials support.
   - Role-based authorization (`requireAuthenticatedRole()`) on all protected endpoints.
   - Audit logging in `login_logs` tracking IP addresses, user agents, and login outcomes.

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
- **Architecture:** Modular RESTful API endpoints returning unified JSON structures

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
        string phone UK
        string password_hash
        enum role "farmer, buyer, admin"
        string district
        string address
        boolean is_verified
        datetime created_at
    }

    categories {
        int id PK
        string name
        string name_bn
        string slug UK
        string icon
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
        string payment_status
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
    }

    payments {
        int id PK
        int order_id FK
        decimal amount
        string payment_method
        string payment_status
        string transaction_id
        datetime payment_date
    }

    login_logs {
        int id PK
        int user_id FK
        string ip_address
        string user_agent
        string status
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
3. Create database:
   ```sql
   CREATE DATABASE amar_foshol CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
4. Import the provided export file:
   ```bash
   mysql -u root amar_foshol < amar_foshol_final.sql
   ```

### 2. Backend Setup
1. Ensure the backend directory is accessible via Apache. In this project setup, an Apache Alias or junction links:
   - Target: `C:\amar-foshol\amar-foshol-backend`
   - URL: `http://localhost/amar-foshol-backend/`
2. Configure database credentials in `amar-foshol-backend/config/db.php` if different from default:
   ```php
   $host = '127.0.0.1';
   $db   = 'amar_foshol';
   $user = 'root';
   $pass = '';
   ```

### 3. Frontend Setup
1. In the project root (`c:\amar-foshol`), install frontend dependencies:
   ```bash
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## 🔑 Demo & Test Accounts

| Role | Name | Email | Password | Access / Portal |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | AmarFoshol Admin | `admin@amarfoshol.com` | `Farmer@123` | `/admin/dashboard` |
| **Farmer** | Abdul Karim | `farmer@amarfoshol.com` | `Farmer@123` | `/farmer/dashboard` |
| **Buyer** | Tanvir Ahmed | `buyer@amarfoshol.com` | `Buyer@123` | `/buyer/dashboard` |

---

## 📡 API Endpoints Reference

### Public Endpoints
- `GET /api/categories/get.php` – Retrieve product categories
- `GET /api/products/get.php` – Search, filter, and paginate catalog

### Authentication Endpoints
- `POST /api/auth/register.php` – Register farmer or buyer
- `POST /api/auth/login.php` – Authenticate user and initiate session
- `POST /api/auth/logout.php` – Terminate session
- `GET /api/auth/me.php` – Retrieve active authenticated session

### Farmer Endpoints (Protected: `farmer`)
- `GET /api/farmer/stats.php` – Farmer KPIs (revenue, products, orders)
- `GET /api/farmer/products/get.php` – Farmer catalog listings
- `POST /api/farmer/products/create.php` – List new agricultural product
- `POST /api/farmer/products/update.php` – Update existing product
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
- **Critical Workflows:** Run `php src/test_critical_workflows.php` to verify all 25 core workflows.
- **Frontend Quality:** Run `npm run lint` (0 errors) and `npm run build` (successful production bundle).
- **PHP Syntax:** All 32 PHP backend files verified with `php -l`.

---

## 📄 License
This project is developed for academic evaluation and production marketplace demonstration. All rights reserved.
