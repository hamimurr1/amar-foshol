# 📸 AmarFoshol – Product Image Upload & Profile Photo Feature Report

**Feature Release:** Product Image Upload & Registration Profile Photo  
**Project:** AmarFoshol (আমার ফসল) – Multi-Vendor Agricultural Marketplace  
**Date:** November 28, 2026  
**Implementation Status:** **COMPLETED & VERIFIED (100% Tests Passing)**

---

## 1. Executive Summary

This engineering implementation adds direct, secure file-upload capabilities to the AmarFoshol platform:
1. **Product Image Upload:** Farmers can upload local crop photos (JPG, PNG, WEBP, max 5 MB) directly from the Farmer Dashboard during product creation and editing. Stored securely on the backend in `uploads/products/` and rendered across the Marketplace, Farmer Dashboard, and Product Modals while retaining full backward compatibility for legacy image URLs.
2. **Profile Photo During Registration:** Both Farmers and Buyers can optionally upload a profile photo during registration. Stored securely in `uploads/profiles/`, saved to the newly migrated `profile_image` column in `users`, and rendered inside the Navbar, Farmer Dashboard, Buyer Dashboard, and Admin User Directory.

---

## 2. Database Migration Details

- **Target Table:** `users`
- **Migration Script:** `src/migrate_profile_image.php`
- **SQL Executed:**
  ```sql
  ALTER TABLE users ADD COLUMN profile_image VARCHAR(255) NULL AFTER district;
  ```
- **Verification:**
  - Column `profile_image` exists as `varchar(255) NULL`.
  - Zero data loss or corruption of existing 61 user records.
  - Users without a photo maintain `NULL` and render default role-based avatars (`👨‍🌾`, `🛒`, `🛡️`).
- **SQL Export:** Live database re-dumped to `amar_foshol_final.sql`.

---

## 3. Backend Endpoints & Architecture

### A. Dedicated Image Upload APIs

1. **`POST /api/upload/product-image.php`**
   - **Role Protection:** Enforces authenticated session with role `farmer` (`requireAuthenticatedRole('farmer')`).
   - **File Validation:**
     - Checks PHP upload error codes.
     - Enforces 5 MB file size limit.
     - Inspects true MIME type with `finfo(FILEINFO_MIME_TYPE)` (strictly allows `image/jpeg`, `image/png`, `image/webp`).
     - Verifies image integrity using `getimagesize()`.
   - **Storage:** Generates unique server-side filename (`prod_<hex16>_<timestamp>.<ext>`) and saves to `uploads/products/`.
   - **Path Returned:** Relative web path `uploads/products/<unique_name>.<ext>`.

2. **`POST /api/upload/profile-image.php`**
   - **Access:** Public / Registration stage (usable before login) as well as by authenticated users.
   - **File Validation:** Same strict MIME, `getimagesize()`, and 5 MB size checks.
   - **Storage:** Generates unique server-side filename (`user_<hex16>_<timestamp>.<ext>`) and saves to `uploads/profiles/`.
   - **Path Returned:** Relative web path `uploads/profiles/<unique_name>.<ext>`.

### B. Security Hardening
- **Script Execution Protection (`uploads/.htaccess`):**
  ```apache
  <FilesMatch "(?i)\.(php|phtml|php3|php4|php5|php7|phps|phar|inc|pl|py|cgi|sh|exe|asp|aspx)$">
      Order Deny,Allow
      Deny from all
  </FilesMatch>
  Options -Indexes
  ```
- Cryptographically random filenames prevent overwriting, enumeration, and path traversal attacks.
- Only relative paths are stored in the database; server filesystem paths are never leaked.

### C. Updated Backend Endpoints
- `amar-foshol-backend/config/auth.php`: `getAuthenticatedUser()` includes `profileImage`.
- `amar-foshol-backend/api/auth/register.php`: Accepts `profileImage` in JSON and supports direct multipart file upload in `$_FILES['photo']`.
- `amar-foshol-backend/api/auth/login.php`: Selects and returns `profileImage` in user session data.
- `amar-foshol-backend/api/admin/users/get.php`: Includes `profileImage` in admin user list.

---

## 4. Frontend Components & User Experience

### A. Reusable API Helper: `getImageUrl()` (`src/services/api.js`)
- Transforms relative backend paths (`uploads/products/...`, `uploads/profiles/...`) into valid browser URLs (`/uploads/...` or relative base).
- Automatically preserves full external URLs (`http://`, `https://`, `data:`, `blob:`).

### B. Product Modal & Add/Edit Product (`src/components/AddProductModal.jsx`)
- Clean drag-and-drop styled upload container with upload icon.
- Interactive image preview with immediate file name display.
- One-click "Remove Image" (✕) and "Change Image" triggers.
- Client-side pre-validation: rejects files > 5 MB or unsupported MIME types with user-friendly alerts.
- Automatic backend upload before saving product payload.
- Backward compatibility: preserves existing product image URLs if no new photo is chosen.

### C. Registration Page (`src/pages/Register.jsx`)
- Optional profile photo upload box for both Farmers and Buyers.
- Circular preview with green accent ring upon file selection.
- Allows switching or clearing photo before submission.
- Client and server side validation (5 MB limit, JPG/PNG/WEBP).

### D. Display Components Updated
- **Navbar (`src/components/Navbar.jsx`):** Renders the user's circular profile photo in desktop user chip and mobile drawer menu; falls back to role emoji if no photo uploaded.
- **Farmer Dashboard (`src/pages/FarmerDashboard.jsx`):** Renders profile photo in header banner and uploaded crop images in the product grid and table view.
- **Buyer Dashboard (`src/pages/BuyerDashboard.jsx`):** Renders profile photo in header banner and profile tab; renders product images in order list and tracking cards.
- **Marketplace (`src/pages/Marketplace.jsx`):** Product cards display uploaded crops via `getImageUrl()`.
- **Product Details Modal (`src/components/ProductModal.jsx`):** Product detail view renders uploaded crop photos.
- **Admin Dashboard (`src/pages/AdminDashboard.jsx`):** User management table renders uploaded avatars for farmers and buyers.

### E. Bilingual Translations (EN & BN)
Added full translation dictionaries for `upload.*` and updated `addProductModal.*` and `register.*` in both `src/locales/en.js` and `src/locales/bn.js`.

---

## 5. Automated Quality & Integration Test Results

The automated integration test suite (`src/test_image_upload_features.php`) verified all 12 test cases against the live environment:

| Test Case | Description | Result | Details |
| :---: | :--- | :---: | :--- |
| **TEST 1** | Farmer adds product with JPG image | **PASS** | Uploaded to `uploads/products/prod_...jpg`, product ID 51 created. |
| **TEST 2** | Farmer adds product with PNG image | **PASS** | Uploaded to `uploads/products/prod_...png`. |
| **TEST 3** | Farmer edits product & replaces image | **PASS** | WEBP image uploaded; database `image_url` updated. |
| **TEST 4** | Buyer sees uploaded product image in Marketplace | **PASS** | Marketplace API returned product with uploaded image path. |
| **TEST 5** | Farmer registration with profile image | **PASS** | Profile uploaded to `uploads/profiles/user_...jpg`; stored in `users`. |
| **TEST 6** | Buyer registration with profile image | **PASS** | Profile uploaded to `uploads/profiles/user_...png`; stored in `users`. |
| **TEST 7** | Registration without profile image | **PASS** | `profileImage` remains `null`; fallback avatars render. |
| **TEST 8** | Profile image persists after login / `me.php` | **PASS** | Session re-login verified avatar persistence. |
| **TEST 9** | Invalid MIME type & oversized file rejection | **PASS** | PHP script file and >5MB file rejected with HTTP 422. |
| **TEST 10** | Unauthorized product upload rejection | **PASS** | Unauthenticated request rejected with HTTP 401. |
| **TEST 11** | External image URLs backward compatibility | **PASS** | Products with external Unsplash URLs continue functioning. |
| **TEST 12** | EN/BN translation keys verification | **PASS** | All new keys verified present in `en.js` and `bn.js`. |

---

## 6. Verification Metrics

- **Automated Integration Tests:** 12 Passed / 0 Failed (100% Pass Rate).
- **ESLint Code Quality:** `npm run lint` -> **0 errors, 0 warnings**.
- **Production Bundle:** `npm run build` -> **Compiled successfully in 721ms**.
- **PHP Syntax:** All 34 PHP backend files verified with `php -l` -> **0 errors**.
