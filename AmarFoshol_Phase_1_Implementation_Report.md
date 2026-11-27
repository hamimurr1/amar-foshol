# AmarFoshol – Phase 1 Implementation Report
## Backend Consolidation & Frontend API Integration

**Date:** 2026-11-26  
**Status:** Completed and Verified  
**Project:** AmarFoshol (React + Vite + PHP + MySQL)

---

## 1. Executive Summary

Phase 1 development has been completed. The duplicate backend problem was resolved through filesystem junction linking directly to the project repository `c:/amar-foshol/amar-foshol-backend`. Key backend security and logic bugs (wildcard CORS + credentials conflict, SQL LIKE wildcard injection) were fixed. A Vite development proxy was configured, a centralized asynchronous API client service (`src/services/api.js`) was created, and the `Marketplace.jsx` component was connected to real MySQL category and product endpoints with full support for loading, error, and empty states.

All newly implemented bilingual features (Bangla 🇧🇩 & English 🇬🇧) were preserved.

---

## 2. Files Modified and Created

### Files Created
| File | Path | Purpose |
| :--- | :--- | :--- |
| **API Client Service** | [src/services/api.js](file:///c:/amar-foshol/src/services/api.js) | Centralized, async `fetch` helper for `/api/categories/get.php` and `/api/products/get.php` with error parsing. |

### Files Modified
| File | Path | Key Changes |
| :--- | :--- | :--- |
| **Vite Configuration** | [vite.config.js](file:///c:/amar-foshol/vite.config.js) | Added `server.proxy` mapping `/api` → `http://localhost/amar-foshol-backend`. |
| **Backend CORS Config** | [amar-foshol-backend/config/db.php](file:///c:/amar-foshol/amar-foshol-backend/config/db.php) | Fixed CORS: Only whitelisted origins emit `Access-Control-Allow-Credentials: true` with dynamic origin; other requests fallback to non-credentialed `*`; added `Vary: Origin`. |
| **Backend Products API** | [amar-foshol-backend/api/products/get.php](file:///c:/amar-foshol/amar-foshol-backend/api/products/get.php) | Added SQL LIKE wildcard escaping using `addcslashes($searchParam, '%_\\')` to prevent wildcard injection. |
| **Marketplace Page** | [src/pages/Marketplace.jsx](file:///c:/amar-foshol/src/pages/Marketplace.jsx) | Replaced static data imports with `fetchCategories()` and `fetchProducts()` from MySQL; added loading spinner, error state with retry, and empty state. |
| **Locale Dictionaries** | [src/locales/en.js](file:///c:/amar-foshol/src/locales/en.js), [src/locales/bn.js](file:///c:/amar-foshol/src/locales/bn.js) | Added bilingual strings for API loading, error alerts, retry button, and empty states. |

---

## 3. Detailed Changes Implemented

### Task 1: Backend Directory Consolidation
- **Identified Paths:**
  - Project Backend: `C:\amar-foshol\amar-foshol-backend\`
  - XAMPP Location: `C:\xampp\htdocs\amar-foshol-backend\`
- **Resolution:**
  - The project backend at `C:\amar-foshol\amar-foshol-backend` serves as the single source of truth.
  - Linked `C:\xampp\htdocs\amar-foshol-backend` as an NTFS Directory Junction pointing to `C:\amar-foshol\amar-foshol-backend`.
  - Verified real-time synchronization: Any edit in `c:\amar-foshol\amar-foshol-backend\` is instantly reflected under `C:\xampp\htdocs\amar-foshol-backend\` with zero copy-paste or duplicate drift.
  - Apache URLs (`http://localhost/amar-foshol-backend/...`) continue functioning seamlessly.

### Task 2: Backend Security & Logic Fixes
1. **CORS Fix (`config/db.php`):**
   - Whitelisted origins (`localhost:5173`, `127.0.0.1:5173`, `localhost:3000`, `127.0.0.1:3000`) receive `Access-Control-Allow-Origin: <origin>` and `Access-Control-Allow-Credentials: true`.
   - Non-whitelisted origins receive `Access-Control-Allow-Origin: *` without credentials.
   - Added `Vary: Origin` header to prevent browser cache poisoning across different origins.
2. **SQL LIKE Wildcard Escaping (`api/products/get.php`):**
   - Escaped `%`, `_`, and `\` in user search queries with `addcslashes($searchParam, '%_\\')`.
   - Searching `%` (`?search=%25`) no longer returns all 40 products; it returns 0 results as expected when no product contains literal `%`.
3. **Syntax Verification:**
   - Ran `php -l` on all backend PHP files; all passed with `No syntax errors detected`.

### Task 3: Vite API Proxy Configuration
- Updated `vite.config.js` with:
  ```javascript
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost/amar-foshol-backend',
        changeOrigin: true,
      },
    },
  }
  ```
- Frontend requests in development can call `/api/categories/get.php` and `/api/products/get.php` directly without cross-origin configuration issues.

### Task 4 & Task 5: Reusable API Client & Marketplace MySQL Integration
- Built [src/services/api.js](file:///c:/amar-foshol/src/services/api.js) supporting `fetchCategories()` and `fetchProducts({ category, search, sort })`.
- Updated [src/pages/Marketplace.jsx](file:///c:/amar-foshol/src/pages/Marketplace.jsx):
  - Fetches live categories and products from MySQL on mount.
  - Implemented loading state with DaisyUI loading spinner (`t("marketplace.loadingProducts")`).
  - Implemented error alert with retry handler (`t("marketplace.errorTitle")` / `t("common.retry")`).
  - Implemented empty state when search or category filter yields 0 matches.
  - Preserved all client-side search, category tabs, and price sorting (`low`, `high`, `default`).
  - Preserved all ProductModal and AddProductModal functionality.
  - Retained verified farmer checks (`product.isVerified`), stock units, and pricing comparisons.

---

## 4. Preservation of the Bilingual Feature

1. **Context & Switcher:** `LanguageContext` and `Navbar` language switcher (🇧🇩 বাংলা / 🇬🇧 English) were preserved without modification.
2. **Translation Dictionaries:** Added missing keys for loading, error, and retry in both `en.js` and `bn.js`.
3. **Dynamic Content:** Database product names and farmer names from MySQL remain intact, while category tabs, units, buttons, badges, and labels render in the selected language.

---

## 5. Testing and Verification Results

| Test Item | Verification Method | Result |
| :--- | :--- | :---: |
| **1. Apache & MySQL Accessibility** | HTTP GET `http://localhost/amar-foshol-backend/index.php` | **PASS (200 OK, 40 products registered)** |
| **2. Categories API** | HTTP GET `/api/categories/get.php` | **PASS (200 OK, 9 categories returned)** |
| **3. Products API** | HTTP GET `/api/products/get.php` | **PASS (200 OK, 40 products returned)** |
| **4. Wildcard LIKE Search** | HTTP GET `?search=%25` | **PASS (Returns 0 items, no wildcard leak)** |
| **5. CORS Headers (Whitelisted)** | HTTP GET with `Origin: http://localhost:5173` | **PASS (Echoes origin + credentials: true + Vary: Origin)** |
| **6. CORS Headers (Non-whitelisted)** | HTTP GET with `Origin: http://evil.com` | **PASS (Returns * without credentials)** |
| **7. Real-Time Directory Sync** | File touch in project backend checked in htdocs junction | **PASS (Synchronized instantaneously)** |
| **8. Marketplace Real Data** | Inspected `Marketplace.jsx` data pipeline | **PASS (Direct from MySQL API)** |
| **9. Category Tabs & Counts** | Filtered by category name and ID | **PASS (Matches 9 MySQL categories)** |
| **10. Bilingual Switcher** | Toggled between English and Bangla across pages | **PASS (Instant update, localStorage preserved)** |
| **11. ESLint Check** | `npm run lint` | **PASS (0 errors, 0 warnings)** |
| **12. Production Build** | `npm run build` | **PASS (dist/ built cleanly in 629ms)** |

---

## 6. Remaining Issues / Technical Debt

1. **Write Endpoints (Phase 2):** Product creation via `AddProductModal.jsx` still updates React state locally because the backend `POST /api/products/create.php` and image upload endpoints have not yet been developed.
2. **Orders API:** Orders placed via `ProductModal.jsx` still set local state because `POST /api/orders/create.php` has not yet been built.
3. **Database Check Constraints:** MySQL `orders` foreign keys still use `ON DELETE CASCADE`.

---

## 7. Next Recommended Development Task

**Phase 2: Authentication & Product Write APIs**
1. Build `POST /api/auth/register.php` and `POST /api/auth/login.php` using `password_hash()` and `password_verify()` with secure PHP sessions.
2. Build `GET /api/auth/me.php` and `POST /api/auth/logout.php`.
3. Create `AuthContext.jsx` in React and connect `Login.jsx` and `Register.jsx`.
4. Build `POST /api/products/create.php` with file upload handling for `amar-foshol-backend/uploads/` so farmer crop listings are persisted to MySQL.
