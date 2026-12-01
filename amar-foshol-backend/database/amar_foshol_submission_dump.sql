-- ============================================================
-- AmarFoshol – Farmer to Buyer Agricultural Marketplace
-- Final Comprehensive Database Dump & Schema Definition
-- Target DBMS: MySQL 8.0+ / MariaDB 10.4+ (XAMPP Compatible)
-- Character Set: utf8mb4 / Collation: utf8mb4_unicode_ci
-- University Project Submission Ready
-- ============================================================

CREATE DATABASE IF NOT EXISTS `amar_foshol`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `amar_foshol`;

SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------
-- 1. Table structure for: users
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `full_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `phone` VARCHAR(20) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('farmer', 'buyer', 'admin') NOT NULL DEFAULT 'buyer',
    `district` VARCHAR(50) DEFAULT NULL,
    `profile_image` VARCHAR(255) DEFAULT NULL,
    `last_login` TIMESTAMP NULL DEFAULT NULL,
    `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_user_role` (`role`),
    INDEX `idx_user_email` (`email`),
    INDEX `idx_user_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 2. Table structure for: categories
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(50) NOT NULL UNIQUE,
    `icon` VARCHAR(10) DEFAULT NULL,
    `description` TEXT DEFAULT NULL,
    INDEX `idx_category_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 3. Table structure for: products
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `products`;
CREATE TABLE `products` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `farmer_id` INT NOT NULL,
    `category_id` INT NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `price` DECIMAL(10,2) NOT NULL,
    `market_price` DECIMAL(10,2) NOT NULL,
    `stock_quantity` DECIMAL(10,2) NOT NULL,
    `unit` VARCHAR(20) NOT NULL DEFAULT 'kg',
    `rating` DECIMAL(2,1) NOT NULL DEFAULT 5.0,
    `description` TEXT DEFAULT NULL,
    `image_url` VARCHAR(255) DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_products_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE,
    INDEX `idx_products_category` (`category_id`),
    INDEX `idx_products_farmer` (`farmer_id`),
    INDEX `idx_products_price` (`price`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 4. Table structure for: orders
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `orders`;
CREATE TABLE `orders` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `buyer_id` INT DEFAULT NULL,
    `buyer_name` VARCHAR(100) NOT NULL,
    `buyer_phone` VARCHAR(20) NOT NULL,
    `district` VARCHAR(100) DEFAULT NULL,
    `delivery_address` TEXT NOT NULL,
    `product_id` INT DEFAULT NULL,
    `farmer_id` INT DEFAULT NULL,
    `quantity` DECIMAL(10,2) DEFAULT NULL,
    `total_price` DECIMAL(10,2) NOT NULL,
    `status` ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
    `payment_method` VARCHAR(50) NOT NULL DEFAULT 'cod',
    `payment_status` ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_orders_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_orders_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_orders_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_orders_farmer` (`farmer_id`),
    INDEX `idx_orders_buyer` (`buyer_id`),
    INDEX `idx_orders_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 5. Table structure for: order_items
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `order_items`;
CREATE TABLE `order_items` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `order_id` INT NOT NULL,
    `product_id` INT NOT NULL,
    `farmer_id` INT NOT NULL,
    `product_name` VARCHAR(150) NOT NULL,
    `unit_price` DECIMAL(10,2) NOT NULL,
    `quantity` DECIMAL(10,2) NOT NULL,
    `total_price` DECIMAL(10,2) NOT NULL,
    `unit` VARCHAR(20) NOT NULL DEFAULT 'kg',
    `status` ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_order_items_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    INDEX `idx_order_items_order` (`order_id`),
    INDEX `idx_order_items_farmer` (`farmer_id`),
    INDEX `idx_order_items_product` (`product_id`),
    INDEX `idx_order_items_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 6. Table structure for: payments
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `payments`;
CREATE TABLE `payments` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `order_id` INT NOT NULL,
    `buyer_id` INT DEFAULT NULL,
    `amount` DECIMAL(10,2) NOT NULL,
    `payment_method` VARCHAR(50) NOT NULL DEFAULT 'cod',
    `payment_status` ENUM('pending', 'completed', 'failed') NOT NULL DEFAULT 'pending',
    `transaction_id` VARCHAR(100) DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_payments_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_payments_order` (`order_id`),
    INDEX `idx_payments_buyer` (`buyer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 7. Table structure for: login_logs
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `login_logs`;
CREATE TABLE `login_logs` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT DEFAULT NULL,
    `identifier` VARCHAR(100) DEFAULT NULL,
    `status` ENUM('success', 'failed') NOT NULL,
    `ip_address` VARCHAR(45) DEFAULT NULL,
    `user_agent` TEXT DEFAULT NULL,
    `login_time` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_login_logs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_login_logs_user` (`user_id`),
    INDEX `idx_login_logs_time` (`login_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- SEED DATA
-- ============================================================

-- 1. Seed Categories (All 9 Agricultural Categories)
INSERT INTO `categories` (`id`, `name`, `icon`, `description`) VALUES
  (1, 'Vegetables', '🥦', 'Fresh garden vegetables direct from fields'),
  (2, 'Fruits', '🍎', 'Fresh seasonal indigenous fruits'),
  (3, 'Oil', '🛢️', 'Pure mustard, coconut & edible seed oils'),
  (4, 'Meat & Poultry', '🍗', 'Grass-fed beef, desi goat mutton & farm chicken'),
  (5, 'Fish', '🐟', 'River Rui, Katla, and freshwater fish'),
  (6, 'Rice & Grains', '🌾', 'Miniket, Nazirshail, Basmati rice & golden wheat'),
  (7, 'Dairy & Eggs', '🥛', 'Fresh cow milk, organic farm eggs & Bogura curd'),
  (8, 'Spices', '🌶️', 'Pure dried turmeric, native ginger, garlic & chilies'),
  (9, 'Pulses', '🫘', 'Desi masoor, mung beans, chickpeas & mashkolai dal');

-- 2. Seed Users
-- Password for all seed accounts: Farmer@123 (bcrypt hash: $2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i)
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `district`, `profile_image`, `is_verified`, `created_at`) VALUES
  (1, 'Rahim Uddin', 'rahim.uddin@amarfoshol.com', '01710000002', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Narsingdi', NULL, 1, '2026-11-01 10:00:00'),
  (2, 'Karim Mia', 'karim.mia@amarfoshol.com', '01710000003', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Munshiganj', NULL, 1, '2026-11-01 10:15:00'),
  (3, 'Jamal Hossain', 'jamal.hossain@amarfoshol.com', '01710000004', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Faridpur', NULL, 1, '2026-11-01 10:30:00'),
  (4, 'Mokbul Hossain', 'mokbul.hossain@amarfoshol.com', '01710000005', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Bogura', NULL, 1, '2026-11-01 11:00:00'),
  (5, 'Anisur Rahman', 'anisur.rahman@amarfoshol.com', '01710000006', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Jessore', NULL, 1, '2026-11-01 11:15:00'),
  (6, 'Shafiqul Islam', 'shafiqul.islam@amarfoshol.com', '01710000007', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Rangpur', NULL, 1, '2026-11-01 11:30:00'),
  (7, 'Abdul Hasan', 'abdul.hasan@amarfoshol.com', '01710000008', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Rajshahi', NULL, 1, '2026-11-01 12:00:00'),
  (8, 'Sohel Ahmed', 'sohel.ahmed@amarfoshol.com', '01710000009', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Narayanganj', NULL, 1, '2026-11-01 12:15:00'),
  (9, 'Zahirul Haque', 'zahirul.haque@amarfoshol.com', '01710000010', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Tangail', NULL, 1, '2026-11-01 12:30:00'),
  (10, 'Mizanur Rahman', 'mizanur.rahman@amarfoshol.com', '01710000011', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Gazipur', NULL, 1, '2026-11-01 13:00:00'),
  (11, 'Babul Kanti', 'babul.kanti@amarfoshol.com', '01710000012', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Barisal', NULL, 1, '2026-11-01 13:15:00'),
  (12, 'Harunur Rashid', 'harunur.rashid@amarfoshol.com', '01710000013', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Tangail', NULL, 1, '2026-11-01 13:30:00'),
  (13, 'Golam Mostafa', 'golam.mostafa@amarfoshol.com', '01710000014', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Sirajganj', NULL, 1, '2026-11-01 14:00:00'),
  (14, 'Aminul Islam', 'aminul.islam@amarfoshol.com', '01710000015', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Narayanganj', NULL, 1, '2026-11-01 14:15:00'),
  (15, 'Swapan Kumar', 'swapan.kumar@amarfoshol.com', '01710000016', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Bagerhat', NULL, 1, '2026-11-01 14:30:00'),
  (16, 'Lutfar Rahman', 'lutfar.rahman@amarfoshol.com', '01710000017', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Kushtia', NULL, 1, '2026-11-01 15:00:00'),
  (17, 'Delwar Hossain', 'delwar.hossain@amarfoshol.com', '01710000018', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Pabna', NULL, 1, '2026-11-01 15:15:00'),
  (18, 'Monirul Islam', 'monirul.islam@amarfoshol.com', '01710000019', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Gazipur', NULL, 1, '2026-11-01 15:30:00'),
  (19, 'Faruk Ahmed', 'faruk.ahmed@amarfoshol.com', '01710000020', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Mymensingh', NULL, 1, '2026-11-01 16:00:00'),
  (20, 'Alimuddin Sheikh', 'alimuddin.sheikh@amarfoshol.com', '01710000021', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Kushtia', NULL, 1, '2026-11-01 16:15:00'),
  (21, 'Sukumar Das', 'sukumar.das@amarfoshol.com', '01710000022', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Rajbari (Padma River)', NULL, 1, '2026-11-01 16:30:00'),
  (22, 'Gopal Chandra', 'gopal.chandra@amarfoshol.com', '01710000023', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Chandpur (Meghna)', NULL, 1, '2026-11-01 17:00:00'),
  (23, 'Ashraf Ali', 'ashraf.ali@amarfoshol.com', '01710000024', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Mymensingh', NULL, 1, '2026-11-01 17:15:00'),
  (24, 'Khorshed Alam', 'khorshed.alam@amarfoshol.com', '01710000025', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Bhaluka, Mymensingh', NULL, 1, '2026-11-01 17:30:00'),
  (25, 'Abdur Rahman', 'abdur.rahman@amarfoshol.com', '01710000026', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Dinajpur', NULL, 1, '2026-11-01 18:00:00'),
  (26, 'Sirajul Islam', 'sirajul.islam@amarfoshol.com', '01710000027', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Barisal', NULL, 1, '2026-11-01 18:15:00'),
  (27, 'Golam Rabbani', 'golam.rabbani@amarfoshol.com', '01710000028', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Dinajpur', NULL, 1, '2026-11-01 18:30:00'),
  (28, 'Anwar Hossain', 'anwar.hossain@amarfoshol.com', '01710000029', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Rajshahi', NULL, 1, '2026-11-01 19:00:00'),
  (29, 'Mozammel Haque', 'mozammel.haque@amarfoshol.com', '01710000030', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Pabna (Baghabari)', NULL, 1, '2026-11-01 19:15:00'),
  (30, 'Tariqul Islam', 'tariqul.islam@amarfoshol.com', '01710000031', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Tangail', NULL, 1, '2026-11-01 19:30:00'),
  (31, 'Nirmal Barman', 'nirmal.barman@amarfoshol.com', '01710000032', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Sunamganj (Haor)', NULL, 1, '2026-11-01 20:00:00'),
  (32, 'Shashanka Ghosh', 'shashanka.ghosh@amarfoshol.com', '01710000033', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Bogura', NULL, 1, '2026-11-01 20:15:00'),
  (33, 'Motiur Rahman', 'motiur.rahman@amarfoshol.com', '01710000034', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Pabna', NULL, 1, '2026-11-01 20:30:00'),
  (34, 'Nurul Huda', 'nurul.huda@amarfoshol.com', '01710000035', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Nilphamari', NULL, 1, '2026-11-01 21:00:00'),
  (35, 'Zillur Rahman', 'zillur.rahman@amarfoshol.com', '01710000036', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Natore', NULL, 1, '2026-11-01 21:15:00'),
  (36, 'Saidur Rahman', 'saidur.rahman@amarfoshol.com', '01710000037', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Bogura', NULL, 1, '2026-11-01 21:30:00'),
  (37, 'Ibrahim Khalil', 'ibrahim.khalil@amarfoshol.com', '01710000038', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Faridpur', NULL, 1, '2026-11-01 22:00:00'),
  (38, 'Abdul Wadud', 'abdul.wadud@amarfoshol.com', '01710000039', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Kushtia', NULL, 1, '2026-11-01 22:15:00'),
  (39, 'Jalal Uddin', 'jalal.uddin@amarfoshol.com', '01710000040', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Barisal', NULL, 1, '2026-11-01 22:30:00'),
  (40, 'Kamrul Islam', 'kamrul.islam@amarfoshol.com', '01710000041', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'farmer', 'Rajshahi', NULL, 1, '2026-11-01 22:45:00'),
  (41, 'Tanvir Ahmed (Buyer Demo)', 'buyer@amarfoshol.com', '01810000001', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'buyer', 'Dhanmondi, Dhaka', NULL, 1, '2026-11-02 09:00:00'),
  (42, 'AmarFoshol Admin', 'admin@amarfoshol.com', '01910000001', '$2y$10$z/BsundqQiG4vxdA34ZBqOG7otirXHZyusS2MSZAt6nme5D5Qz.0i', 'admin', 'Dhaka', NULL, 1, '2026-11-01 08:00:00');

-- 3. Seed Products (40 Produce Items Across All 9 Categories)
INSERT INTO `products` (`id`, `farmer_id`, `category_id`, `name`, `price`, `market_price`, `stock_quantity`, `unit`, `rating`, `description`, `image_url`) VALUES
  (1, 1, 1, 'Fresh Tomatoes', 40.00, 50.00, 350.00, 'kg', 4.8, 'Naturally ripened, firm red tomatoes harvested fresh from Narsingdi riverbank fields.', 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=700&q=80'),
  (2, 2, 1, 'Fresh Potatoes', 30.00, 38.00, 600.00, 'kg', 4.6, 'High-quality Munshiganj diamond potatoes, perfect for everyday cooking and storage.', 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=700&q=80'),
  (3, 7, 2, 'Fresh Mangoes (Himsagar)', 100.00, 130.00, 400.00, 'kg', 4.9, 'Sweet, fibreless authentic Himsagar mangoes straight from Rajshahi orchards.', 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=700&q=80'),
  (4, 3, 1, 'Red Onions', 55.00, 65.00, 450.00, 'kg', 4.7, 'Spicy and crisp local red onions harvested directly from Faridpur farmers.', 'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=700&q=80'),
  (5, 25, 6, 'Premium Miniket Rice', 68.00, 76.00, 800.00, 'kg', 4.8, 'Long grain, polished and non-sticky Miniket rice from the granary of Dinajpur.', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80'),
  (6, 8, 2, 'Fresh Bananas (Sagor Kola)', 60.00, 75.00, 300.00, 'dozen', 4.5, 'Naturally ripened sweet Sagor bananas delivered directly from the farm.', 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=700&q=80'),
  (7, 4, 1, 'Fresh Green Chili', 90.00, 120.00, 120.00, 'kg', 4.8, 'Extra spicy, freshly plucked organic green chilies from the fertile plains of Bogura.', 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=700&q=80'),
  (8, 5, 1, 'Fresh Eggplant (Gol Begun)', 45.00, 55.00, 200.00, 'kg', 4.7, 'Tender, round purple eggplants grown without harmful pesticides in Jessore.', 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=700&q=80'),
  (9, 6, 1, 'Fresh Cauliflower', 35.00, 45.00, 180.00, 'pieces', 4.6, 'Crisp, compact white cauliflower heads harvested at dawn for maximum freshness.', 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=700&q=80'),
  (10, 9, 2, 'Ripe Papaya', 50.00, 65.00, 160.00, 'kg', 4.6, 'Golden-fleshed sweet papayas packed with natural digestive enzymes and vitamins.', 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?auto=format&fit=crop&w=700&q=80'),
  (11, 10, 2, 'Sweet Jackfruit', 150.00, 190.00, 70.00, 'pieces', 4.8, 'Rich, juicy and sweet national fruit of Bangladesh grown organically in Gazipur.', 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=700&q=80'),
  (12, 11, 2, 'Fresh Guava (Kazi Peyara)', 55.00, 70.00, 250.00, 'kg', 4.7, 'Crisp and juicy large Kazi guavas sourced directly from floating markets in Barisal.', 'https://images.unsplash.com/photo-1536511135899-79a022511475?auto=format&fit=crop&w=700&q=80'),
  (13, 12, 2, 'Madhupur Pineapple', 45.00, 60.00, 180.00, 'pieces', 4.7, 'Famous sweet and aromatic Giant Kew pineapples harvested from Madhupur red soil.', 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=700&q=80'),
  (14, 13, 3, 'Pure Ghani Mustard Oil', 240.00, 280.00, 150.00, 'Liters', 4.9, 'Traditional cold-pressed mustard oil with a strong pungent aroma and 100% purity.', 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=700&q=80'),
  (15, 14, 3, 'Refined Soybean Oil', 175.00, 195.00, 200.00, 'Liters', 4.6, 'Triple-filtered healthy cooking soybean oil directly from agro-processing mills.', 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=700&q=80'),
  (16, 15, 3, 'Cold-Pressed Coconut Oil', 320.00, 380.00, 80.00, 'Liters', 4.8, 'Extra virgin coconut oil extracted from fresh coastal coconuts of Bagerhat.', 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=700&q=80'),
  (17, 16, 3, 'Pure Sesame Oil (Til Oil)', 290.00, 340.00, 60.00, 'Liters', 4.7, 'Naturally extracted aromatic sesame oil for health and authentic culinary taste.', 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=700&q=80'),
  (18, 17, 4, 'Fresh Grass-Fed Beef', 750.00, 820.00, 100.00, 'kg', 4.8, 'Daily slaughtered, halal, grass-fed local cow meat with minimal fat content.', 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=700&q=80'),
  (19, 18, 4, 'Farm Broiler Chicken', 180.00, 210.00, 250.00, 'kg', 4.5, 'Hygienically raised, antibiotic-free broiler chicken processed fresh upon order.', 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=700&q=80'),
  (20, 19, 4, 'Native Sonali Chicken', 290.00, 330.00, 180.00, 'kg', 4.7, 'Free-range Sonali poultry with firm meat texture similar to desi village fowl.', 'https://images.unsplash.com/photo-1548869206-93b036288d7e?auto=format&fit=crop&w=700&q=80'),
  (21, 20, 4, 'Fresh Desi Mutton (Khasi)', 1050.00, 1180.00, 80.00, 'kg', 4.9, 'Premium tender Black Bengal goat meat raised in natural village pastures.', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=700&q=80'),
  (22, 21, 5, 'Fresh River Rui Fish', 360.00, 420.00, 140.00, 'kg', 4.8, 'Freshly netted 2-3 kg Padma river Rui fish, ice-packed immediately after catch.', 'https://images.unsplash.com/photo-1534940562547-06ff2d2ba1d0?auto=format&fit=crop&w=700&q=80'),
  (23, 22, 5, 'Native Katla Fish', 380.00, 440.00, 110.00, 'kg', 4.7, 'Sweet freshwater Katla fish caught from the confluence of the Padma and Meghna.', 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=700&q=80'),
  (24, 23, 5, 'Farm Fresh Tilapia', 180.00, 220.00, 220.00, 'kg', 4.5, 'Clean biofloc and pond-farmed large Tilapia fed with natural feeds.', 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=700&q=80'),
  (25, 24, 5, 'Fresh Pangas Fish', 160.00, 190.00, 260.00, 'kg', 4.5, 'Flowing-water pond cultivated fresh Pangas with tender and flavorful white meat.', 'https://images.unsplash.com/photo-1524704654690-b56c05c78a00?auto=format&fit=crop&w=700&q=80'),
  (26, 26, 6, 'Traditional Nazirshail Rice', 75.00, 85.00, 650.00, 'kg', 4.7, 'Aromatic, slender grain traditional Nazirshail rice, beloved for everyday meals.', 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=700&q=80'),
  (27, 27, 6, 'Aromatic Basmati Rice', 110.00, 130.00, 400.00, 'kg', 4.9, 'Extra-long grain fragrant Basmati rice ideal for biryani and festive dishes.', 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=700&q=80'),
  (28, 28, 6, 'Golden Wheat Grain', 48.00, 58.00, 500.00, 'kg', 4.6, 'Sun-dried whole golden wheat grains for fresh, fiber-rich homemade flour (atta).', 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=700&q=80'),
  (29, 29, 7, 'Pure Cow Milk', 80.00, 95.00, 150.00, 'Liters', 4.9, 'Unadulterated raw full-cream milk directly collected from Baghabari dairy farmers.', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=700&q=80'),
  (30, 30, 7, 'Farm Fresh Brown Eggs', 135.00, 150.00, 450.00, 'dozen', 4.7, 'Daily collected organic brown poultry eggs rich in protein and Omega-3.', 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=700&q=80'),
  (31, 31, 7, 'Free-Range Duck Eggs (Haash er Dim)', 165.00, 185.00, 280.00, 'dozen', 4.8, 'Nutritious large duck eggs from haor ducks that feed naturally in freshwater wetlands.', 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=700&q=80'),
  (32, 32, 7, 'Traditional Bogura Curd (Doi)', 220.00, 260.00, 90.00, 'kg', 4.9, 'Authentic sweet Bogura doi prepared in clay pots following centuries-old heritage recipes.', 'https://images.unsplash.com/photo-1571212515416-fef01fc43637?auto=format&fit=crop&w=700&q=80'),
  (33, 33, 8, 'Pure Dried Turmeric (Holud)', 210.00, 250.00, 140.00, 'kg', 4.8, 'Bright golden organic whole turmeric fingers, naturally sun-dried and pesticide-free.', 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=700&q=80'),
  (34, 34, 8, 'Fresh Desi Ginger (Ada)', 190.00, 230.00, 160.00, 'kg', 4.7, 'Spicy, aromatic hill ginger harvested fresh with intense juice and medicinal value.', 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=700&q=80'),
  (35, 35, 8, 'Native Desi Garlic (Roshun)', 180.00, 220.00, 200.00, 'kg', 4.8, 'Small clove high-aroma Natore desi garlic, superior in flavor to imported varieties.', 'https://images.unsplash.com/photo-1540148426945-6cf22a6b2383?auto=format&fit=crop&w=700&q=80'),
  (36, 36, 8, 'Sun-Dried Red Chili (Shukna Morich)', 280.00, 330.00, 120.00, 'kg', 4.9, 'Hot, vibrant red Bogura chilies sun-dried naturally on courtyard bamboo mats.', 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=700&q=80'),
  (37, 37, 9, 'Red Lentils (Desi Masoor Dal)', 125.00, 145.00, 350.00, 'kg', 4.8, 'Small grain quick-cooking indigenous red lentils packed with plant-based protein.', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=700&q=80'),
  (38, 38, 9, 'Whole Chickpeas (Kabuli Chana)', 115.00, 135.00, 280.00, 'kg', 4.7, 'Large, cleaned wholesome chickpeas ideal for curries, salads and iftar snacks.', 'https://images.unsplash.com/photo-1515543237350-b3eea1ec8082?auto=format&fit=crop&w=700&q=80'),
  (39, 39, 9, 'Polished Mung Beans (Moong Dal)', 140.00, 165.00, 200.00, 'kg', 4.8, 'Yellow split mung dal with a rich buttery nutty flavor and easy digestibility.', 'https://images.unsplash.com/photo-1585996746816-c8a7b9736c41?auto=format&fit=crop&w=700&q=80'),
  (40, 40, 9, 'Black Gram (Mashkolai Dal)', 130.00, 150.00, 180.00, 'kg', 4.7, 'Authentic Rajshahi Mashkolai dal, traditional favorite for winter ruti and khichuri.', 'https://images.unsplash.com/photo-1505253758473-96b3015f21c9?auto=format&fit=crop&w=700&q=80');

-- 4. Seed Multi-Item Demo Orders
INSERT INTO `orders` (`id`, `buyer_id`, `buyer_name`, `buyer_phone`, `district`, `delivery_address`, `product_id`, `farmer_id`, `quantity`, `total_price`, `status`, `payment_method`, `payment_status`, `created_at`) VALUES
  (1, 41, 'Tanvir Ahmed (Buyer Demo)', '01810000001', 'Dhaka', 'House 14, Road 5, Dhanmondi, Dhaka', 1, 1, 5.00, 440.00, 'pending', 'cod', 'unpaid', '2026-11-20 14:30:00'),
  (2, 41, 'Tanvir Ahmed (Buyer Demo)', '01810000001', 'Dhaka', 'House 14, Road 5, Dhanmondi, Dhaka', 5, 25, 10.00, 680.00, 'delivered', 'cod', 'paid', '2026-11-22 11:00:00');

-- 5. Seed Order Items (Itemized Multi-Vendor Records)
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `farmer_id`, `product_name`, `unit_price`, `quantity`, `total_price`, `unit`, `status`, `created_at`) VALUES
  (1, 1, 1, 1, 'Fresh Tomatoes', 40.00, 5.00, 200.00, 'kg', 'pending', '2026-11-20 14:30:00'),
  (2, 1, 14, 13, 'Pure Ghani Mustard Oil', 240.00, 1.00, 240.00, 'Liters', 'pending', '2026-11-20 14:30:00'),
  (3, 2, 5, 25, 'Premium Miniket Rice', 68.00, 10.00, 680.00, 'kg', 'delivered', '2026-11-22 11:00:00');

-- 6. Seed Payment Audit Records
INSERT INTO `payments` (`id`, `order_id`, `buyer_id`, `amount`, `payment_method`, `payment_status`, `transaction_id`, `created_at`) VALUES
  (1, 1, 41, 440.00, 'cod', 'pending', NULL, '2026-11-20 14:30:00'),
  (2, 2, 41, 680.00, 'cod', 'completed', 'COD-TXN-20261122-002', '2026-11-22 11:00:00');

-- 7. Seed Login Tracking & Security Audit Records
INSERT INTO `login_logs` (`id`, `user_id`, `identifier`, `status`, `ip_address`, `user_agent`, `login_time`) VALUES
  (1, 42, 'admin@amarfoshol.com', 'success', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', '2026-11-20 08:30:00'),
  (2, 1, 'rahim.uddin@amarfoshol.com', 'success', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', '2026-11-20 09:15:00'),
  (3, 41, 'buyer@amarfoshol.com', 'success', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', '2026-11-20 14:20:00'),
  (4, NULL, 'hacker@unknown.com', 'failed', '192.168.1.105', 'Mozilla/5.0 (Unknown Bot)', '2026-11-20 16:45:00');

-- ============================================================
-- End of Database Dump
-- ============================================================
