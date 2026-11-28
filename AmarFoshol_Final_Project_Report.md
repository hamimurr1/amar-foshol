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
| **Language System** | React Context + LocalStorage | Bilingual (বাংলা / English) |
| **Backend Runtime** | PHP via Apache (XAMPP) | PHP 8.2.12, Apache 2.4 |
| **Database** | MariaDB / MySQL | 10.4.32-MariaDB |
| **Authentication** | Session + HTTP-Only Cookie | BCrypt password hashing |
| **Data Integrity** | InnoDB Transactions | Strict Foreign Keys, Row-Level Locks |

---

## 3. Database Architecture & Verified Schema

The system operates on 7 normalized tables in the `amar_foshol` database:

1. **`users` (61 records):** Stores identity, bcrypt hashes, roles (`farmer`, `buyer`, `admin`), phone, district, address, and verification badges (`is_verified`).
2. **`categories` (9 records):** Classifies agricultural goods (Paddy & Rice, Vegetables, Fruits, Spices, Dairy & Eggs, Fish & Aquaculture, Pulses & Lentils, Jute & Fibers, Organic Specials).
3. **`products` (46 records):** Agricultural catalog items tied to individual farmers (`farmer_id`), stock quantities (`stock_quantity`), pricing, and ratings.
4. **`orders` (13 records):** Master order records tracking buyer details, delivery addresses, order statuses, and payment methods.
5. **`order_items` (18 records):** Granular items tied to specific farmers, enabling multi-vendor order distribution, individual fulfillment workflows, and stock tracking.
6. **`payments` (13 records):** Financial settlement records matching orders.
7. **`login_logs` (45 records):** Security audit trail capturing login events, IP addresses, user agents, and outcomes.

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

## 4. Role-Based Features & Workflow Implementation

### A. Public & Marketplace Experience
- **Landing Page:** Hero section, statistical impact counter, value proposition banners, seasonal featured crops, "How It Works" step-by-step walkthrough, and responsive footer.
- **Bilingual Switcher:** Segregated toggle in the Navbar allowing instantaneous zero-refresh switching between English and Bangla across all UI strings, form labels, errors, and toasts.
- **Marketplace:** Real-time search with debounced server queries, category filtering, price range sorting, pagination, stock availability badges, and direct "Add to Cart" triggers.

### B. Farmer Portal (`/farmer/dashboard`)
- **KPI Metrics:** Total revenue earned, active listings, pending orders, and total units sold.
- **Crop Management:** Modal-driven Product CRUD with client and server validation (price > 0, stock >= 0, category assignment).
- **Incoming Orders:** Granular view of incoming orders containing the farmer's crops. Status progression (`pending` -> `confirmed` -> `shipped` -> `delivered` -> `cancelled`).
- **Data Isolation:** Strict SQL clauses (`WHERE farmer_id = :id`) preventing farmers from seeing or mutating other farmers' crops or sales.

### C. Buyer Portal (`/buyer/dashboard` & Shopping Flow)
- **Cart & Checkout:** Persistent shopping cart with real-time stock validation via `/api/cart/validate.php`. Checkout form collecting recipient details, division/district, delivery address, and payment method (COD or bKash/Nagad mock).
- **Atomic Order Creation:** Concurrency-safe order placement deducting stock using `SELECT ... FOR UPDATE` row-level locks.
- **Order Tracking:** Real-time fulfillment status monitoring.
- **Cancellation & Stock Rollback:** Buyers can cancel pending orders via `/api/buyer/orders/cancel.php`. The backend atomically updates order and payment status and immediately restores inventory quantities.

### D. Administrator Portal (`/admin/dashboard`)
- **Platform Analytics:** Real-time platform KPI cards displaying Total Registered Users, Total Agricultural Listings, Global Orders, and Platform Revenue.
- **User Management:** Paginated user directory with search by name/email/phone, role filtering (`all`, `farmer`, `buyer`, `admin`), and one-click seller verification toggle (`is_verified`).
- **Product Monitoring:** Comprehensive catalog oversight showing seller attribution, unit prices, market benchmarks, and stock flags.
- **Order Monitoring:** System-wide order ledger with itemized breakdown, buyer details, and fulfillment tracking.
- **RBAC Protection:** Strict HTTP 403 Forbidden enforcement on non-admin accounts attempting to reach `/api/admin/*`.

---

## 5. Security & Verification Audit

- **Authentication:** Enforces secure PHP sessions with `HttpOnly` cookie flags. Passwords verified with `password_verify()` against standard `BCRYPT` hashes.
- **Input Sanitization:** Prepared statements across all SQL queries protect against SQL injection. Strict escaping on LIKE wildcards.
- **Frontend Code Quality:** ESLint reports **0 errors** and **0 warnings**.
- **Production Build:** `vite build` completed successfully in under 1 second.
- **Backend Code Quality:** All 32 PHP backend files passed syntax verification (`php -l`) with 0 errors.
- **Integration Test Suite:** 25 out of 25 end-to-end integration tests passed with 100% success.
