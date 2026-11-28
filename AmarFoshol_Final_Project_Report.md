# 🌾 AmarFoshol – Final Project Report

**Project Name:** AmarFoshol (আমার ফসল) – Agricultural Marketplace  
**Version:** 1.0.0 Production Ready  
**Date of Completion:** November 28, 2026  
**Auditor / Lead Developer:** Senior Full-Stack Engineer  
**Status:** **READY FOR SUBMISSION (Production-Grade)**

---

## 1. Executive Summary

AmarFoshol is an end-to-end digital multi-vendor agro-marketplace tailored to the socioeconomic context of Bangladesh. The platform directly bridges grassroots rural farmers with urban consumers and commercial buyers. By removing intermediaries ("Dalals/Farias"), it eliminates excessive markups and guarantees transparent price discovery, freshness of produce, and fair farm-gate returns.

The project features a modern responsive Single Page Application (SPA) built with React 19, Vite 8, and Tailwind CSS, coupled with a robust, modular PHP 8.2+ REST backend running over Apache and MariaDB.

---

## 2. Technical Stack & Configuration

| Layer | Technology | Version / Configuration |
| :--- | :--- | :--- |
| **Frontend Runtime** | React, Vite | React 19.2, Vite 8.3 |
| **Routing** | React Router DOM | v7.13 |
| **Styling** | Tailwind CSS & DaisyUI | Tailwind 4.2, DaisyUI 5.7 |
| **Language System** | React Context + LocalStorage | Bilingual (বাংলা / English, 595 keys) |
| **Backend Runtime** | PHP via Apache (XAMPP) | PHP 8.2.12, Apache 2.4 |
| **Database** | MariaDB / MySQL | 10.4.32-MariaDB (`amar_foshol`) |
| **Authentication** | Session + HTTP-Only Cookie | BCrypt password hashing, session regeneration |
| **Data Integrity** | InnoDB Transactions | Strict Foreign Keys, Row-Level Locks (`FOR UPDATE`) |
| **Image Storage** | Local Dedicated Directories | `uploads/products/`, `uploads/profiles/`, `.htaccess` hardened |

---

## 3. Database Architecture & Verified Schema

The system operates on 7 normalized tables in the `amar_foshol` database:

1. **`users` (62 records):** Stores identity, bcrypt hashes, roles (`farmer`, `buyer`, `admin`), phone, district, profile photos (`profile_image`), last login timestamps (`last_login`), and verification badges (`is_verified`).
2. **`categories` (9 records):** Classifies agricultural goods (Vegetables, Fruits, Oil, Meat & Poultry, Fish, Rice & Grains, Dairy & Eggs, Spices, Pulses).
3. **`products` (46 records):** Agricultural catalog items tied to individual farmers (`farmer_id`), stock quantities (`stock_quantity`), pricing, ratings, descriptions, and uploaded/external image paths (`image_url`).
4. **`orders` (11 records):** Master order records tracking buyer details, delivery addresses, order statuses, and payment methods.
5. **`order_items` (11 records):** Granular items tied to specific farmers, enabling multi-vendor order distribution, individual fulfillment workflows, and stock tracking.
6. **`payments` (11 records):** Financial settlement records matching orders.
7. **`login_logs` (54 records):** Security audit trail capturing login events, IP addresses, user agents, status (`success`/`failed`), and timestamps.

### Entity Relationship Diagram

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

## 4. Key Functional Modules

### 4.1. Role-Based Access Control & Portals
- **Farmer Portal (`/farmer/dashboard`):** Real-time inventory monitoring, local crop image uploads, multi-vendor order reception, order confirmation (`confirmed`), fulfillment dispatch (`shipped`), delivery confirmation (`delivered`), and sales revenue analytics.
- **Buyer Portal (`/buyer/dashboard`):** Multi-item shopping cart, instant stock validation, order placement, real-time status tracking, and one-click order cancellation with automated stock restoration.
- **Admin Portal (`/admin/dashboard`):** Executive KPI dashboard, real-time user directory with search/role filters, one-click seller verification badge toggle, product catalog moderation, and global order oversight.

### 4.2. Local Image Upload & Reverse-Proxy Delivery
- Supports **JPG, JPEG, PNG, and WEBP** with server-side MIME type verification (`finfo`, `getimagesize`) and 5MB file size limits.
- Stored in dedicated `amar-foshol-backend/uploads/products/` and `amar-foshol-backend/uploads/profiles/` directories.
- Protected by `.htaccess` rules denying execution of PHP, shell, or executable scripts.
- Served through Vite's development reverse proxy (`/uploads` -> Apache port 80) and Apache alias in production, with seamless fallback for legacy external Unsplash URLs.

### 4.3. Concurrency-Safe Order & Inventory Engine
- Implements atomic database transactions with row-level locks (`SELECT stock_quantity FROM products WHERE id = :id FOR UPDATE`).
- Verifies stock availability and server-side pricing before accepting orders.
- Segregates multi-vendor cart checkouts into discrete `order_items` records for independent farmer fulfillment.
- Restores stock atomically if an order is cancelled by the buyer before confirmation.

### 4.4. Bilingual Architecture (EN / BN)
- Complete language parity across English (`src/locales/en.js`) and Bangla (`src/locales/bn.js`).
- 595 standardized keys verified with automated translation audit (`node scripts/audit_translations.js`).
- Dynamic category and order status translation support with instant toggle and `localStorage` persistence.

---

## 5. Security & Verification Audit

- **Authentication:** BCrypt password hashing (`password_hash`), session regeneration on login, zero password hashes exposed in API responses.
- **Access Control:** `requireAuthenticatedRole()` on all protected endpoints returning HTTP 401/403.
- **SQL Injection Prevention:** 100% prepared PDO statements with parameterized bindings and escaped LIKE wildcards.
- **Static Analysis:** ESLint 0 errors, 0 warnings.
- **Production Build:** Vite optimized bundle generated in 760ms without warnings.
- **PHP Syntax:** All 34 backend files verified error-free with `php -l`.

---

## 6. Conclusion
The AmarFoshol platform is fully realized, thoroughly verified across all functional workflows, and ready for university submission and academic defense.
