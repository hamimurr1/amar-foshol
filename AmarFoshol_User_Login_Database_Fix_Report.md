# 🛠️ AmarFoshol – Users Table & Login Logs Database Synchronization Bug Fix Report

**Issue Addressed:** Users Table & Login Logs Database Synchronization Discrepancies  
**Project:** AmarFoshol (আমার ফসল) – Agricultural Marketplace  
**Date of Completion:** November 28, 2026  
**Auditor / Lead Engineer:** Senior Full-Stack Engineer  
**Status:** **RESOLVED & VERIFIED ON LIVE MYSQL DATABASE (`amar_foshol`)**

---

## 1. Executive Summary & Root Cause Analysis

### Diagnosis & Findings
1. **Database Identity & Connection Consistency:**
   - Active Database: Verified that backend (`config/db.php`), registration (`api/auth/register.php`), login (`api/auth/login.php`), and admin APIs (`api/admin/users/get.php`) connect to the exact same MySQL database: **`amar_foshol`** on port 3306.
   - Host Connection: Standard `127.0.0.1:3306`, user `root`, database `amar_foshol`.
2. **Root Cause of Registration / Sync Discrepancies:**
   - **Lack of Phone Uniqueness Check:** `api/auth/register.php` validated duplicate email addresses but lacked explicit server-side validation for duplicate phone numbers. When duplicate phone numbers were provided, it could cause collisions or confusion during phone-based login lookups (`SELECT ... WHERE email = :p OR phone = :p`).
   - **Non-Transactional User Creation:** User record insertion was not wrapped in an explicit ACID database transaction with rollback guarantees on failure.
   - **Missing `last_login` Column:** The `users` table had no `last_login` column, preventing administrators and user session APIs from tracking live active login times.
3. **Login Logs Inspection:**
   - The `login_logs` table already existed in `amar_foshol`, but required index optimization on `user_id` and `login_time`.
   - Logging calls in `api/auth/login.php` now strictly log both successful and failed attempts (`status = 'success'` and `'failed'`), recording IP address, user agent, and timestamp without exposing passwords.
4. **Admin Dashboard User Directory:**
   - Verified that `AdminDashboard.jsx` does not contain any hardcoded dummy user arrays. It loads dynamically from `GET /api/admin/users/get.php` (ordered by `u.id DESC`).
   - The API now returns `lastLogin`, `profileImage`, `createdAt`, `productCount`, and `orderCount` for every registered user.

---

## 2. Database Migrations Applied

### Migration 1: Safe Addition of `last_login` Column & Index
- **File:** `src/migrate_last_login.php`
- **SQL Executed:**
  ```sql
  ALTER TABLE users ADD COLUMN last_login TIMESTAMP NULL DEFAULT NULL AFTER profile_image;
  ALTER TABLE users ADD INDEX idx_user_phone (phone);
  ```
- **Verification:**
  - Table `users` schema confirmed:
    - `id` (int, PK, auto_increment)
    - `full_name` (varchar 100)
    - `email` (varchar 100, UNIQUE)
    - `phone` (varchar 20, INDEXED)
    - `password_hash` (varchar 255)
    - `role` (enum: 'farmer','buyer','admin')
    - `district` (varchar 50)
    - `profile_image` (varchar 255)
    - `last_login` (timestamp NULL)
    - `is_verified` (tinyint 1)
    - `created_at` (timestamp)
  - All 60 historical user records remained completely intact.

---

## 3. Backend & Frontend Code Changes

| File | Nature of Changes |
| :--- | :--- |
| **`amar-foshol-backend/api/auth/register.php`** | Added duplicate phone validation; wrapped user creation in database transaction (`beginTransaction()`, `commit()`, `rollBack()`); enforced server-side `NOW()` timestamp. |
| **`amar-foshol-backend/api/auth/login.php`** | Added atomic update of `users.last_login = NOW()`; verified logging to `login_logs` for both valid logins and failed credential attempts. |
| **`amar-foshol-backend/config/auth.php`** | Updated `getAuthenticatedUser()` to retrieve and return `lastLogin`. |
| **`amar-foshol-backend/api/admin/users/get.php`** | Included `last_login` in SELECT query and returned in payload array as `lastLogin`. |
| **`src/pages/AdminDashboard.jsx`** | Rendered registration date (`createdAt`) and `lastLogin` timestamp under user credentials in User Management table. |
| **`amar_foshol_final.sql`** | Updated MySQL database dump reflecting the new schema and index. |

---

## 4. Actual End-to-End Test Execution Results

The dedicated verification test script (`src/test_db_synchronization.php`) executed 13 automated checks directly against the live MySQL server:

```
=== AMARFOSHOL USERS & LOGIN LOGS DATABASE SYNC TEST ===

[DB CHECK] Active MySQL Database: amar_foshol

[BASELINE] Initial Users: 60 | Initial Orders: 11

[TEST 1] Register new Farmer: PASS (ID: 74, Email: sync_farmer_1795832233@test.com)
[TEST 2] Verify Farmer in MySQL users table: PASS (Found in amar_foshol.users table)
[TEST 3] Login as Farmer: PASS (Login successful)
[TEST 4] Verify successful record in login_logs table: PASS (Log ID: 51, Time: 2026-11-28 08:17:14)
[TEST 5] Verify users.last_login updated in DB: PASS (last_login: 2026-11-28 08:17:14)
[TEST 6] Register new Buyer: PASS (ID: 75, Email: sync_buyer_1795832233@test.com)
[TEST 7] Verify Buyer in MySQL users table: PASS (Found in amar_foshol.users table)
[TEST 8] Login as Buyer: PASS (Login successful)
[TEST 9] Verify successful Buyer login log in MySQL: PASS (Log ID: 52)
[TEST 10] Incorrect password rejection & failed login logging: PASS (Log ID: 53, status: failed)
[TEST 11] Open Admin Dashboard (/api/admin/users/get.php): PASS (Both Farmer ID 74 and Buyer ID 75 appear in live listing)
[TEST 12] Refresh Admin Dashboard & verify persistence: PASS (Records persist correctly)
[TEST 13] Integrity of historical records, orders, and dummy users: PASS

[CLEANUP] Ephemeral test accounts successfully purged. Live database integrity verified.
=== ALL 13 REAL DATABASE SYNCHRONIZATION TESTS PASSED PERFECTLY ===
```

---

## 5. Verification Matrix Summary

| Requirement | Test Scenario | Verified Result | Status |
| :--- | :--- | :--- | :---: |
| **Database Identity** | Query `SELECT DATABASE()` | Returned `amar_foshol` on 127.0.0.1:3306 | **PASS** |
| **Farmer Registration** | POST `/api/auth/register.php` with unique farmer | User inserted with ID, hashed password | **PASS** |
| **Farmer in `users` Table** | Direct SQL query `SELECT * FROM users` | Verified row exists in `amar_foshol.users` | **PASS** |
| **Farmer Login & Log** | POST `/api/auth/login.php` | Status 200, row created in `login_logs` | **PASS** |
| **`users.last_login` Update** | Direct SQL query `SELECT last_login` | Updated to current timestamp | **PASS** |
| **Buyer Registration** | POST `/api/auth/register.php` with unique buyer | User inserted with role `buyer` | **PASS** |
| **Buyer in `users` Table** | Direct SQL query `SELECT * FROM users` | Verified row exists in `amar_foshol.users` | **PASS** |
| **Buyer Login & Log** | POST `/api/auth/login.php` | Status 200, row created in `login_logs` | **PASS** |
| **Failed Login Logging** | POST `/api/auth/login.php` with bad password | Status 401, log entry with status `failed` | **PASS** |
| **Admin Dashboard Sync** | GET `/api/admin/users/get.php` | Both new users appear in live directory | **PASS** |
| **Persistence on Refresh** | Re-fetch `/api/admin/users/get.php` | Both users persist; 0 records dropped | **PASS** |
| **Data Integrity** | Snapshot comparison | Historical users (ID 42..73) & orders unchanged | **PASS** |

---

## 6. Build & Code Quality Metrics

- **ESLint Analysis:** `npm run lint` -> **0 errors, 0 warnings**.
- **Production Build:** `npm run build` -> **Compiled successfully in 727ms** (Exit code 0).
- **PHP Syntax:** All 34 backend PHP files verified with `php -l` -> **0 syntax errors**.
- **Database Dump:** Refreshed at `amar_foshol_final.sql` (84.1 KB).
