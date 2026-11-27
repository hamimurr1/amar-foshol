-- ============================================================
-- AmarFoshol Phase 4 Database Migration
-- Multi-Item Orders, Order Items, Payments & Fulfillment
-- ============================================================

USE amar_foshol;

-- 1. Create order_items table for normalized itemized multi-vendor orders
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    farmer_id INT NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL DEFAULT 'kg',
    status ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_farmer FOREIGN KEY (farmer_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_order_items_order (order_id),
    INDEX idx_order_items_farmer (farmer_id),
    INDEX idx_order_items_product (product_id),
    INDEX idx_order_items_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Safely add district, payment fields to orders and make legacy single-item columns nullable
ALTER TABLE orders ADD COLUMN IF NOT EXISTS district VARCHAR(100) NULL AFTER buyer_phone;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) NOT NULL DEFAULT 'cod' AFTER status;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid' AFTER payment_method;

ALTER TABLE orders MODIFY COLUMN product_id INT NULL;
ALTER TABLE orders MODIFY COLUMN farmer_id INT NULL;
ALTER TABLE orders MODIFY COLUMN quantity DECIMAL(10,2) NULL;

-- 3. Create payments table
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    buyer_id INT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'cod',
    payment_status ENUM('pending', 'completed', 'failed') NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(100) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_payments_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_payments_order (order_id),
    INDEX idx_payments_buyer (buyer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Migrate existing legacy single-item orders into order_items
INSERT INTO order_items (order_id, product_id, farmer_id, product_name, unit_price, quantity, total_price, unit, status, created_at)
SELECT 
    o.id AS order_id,
    o.product_id,
    o.farmer_id,
    p.name AS product_name,
    p.price AS unit_price,
    o.quantity,
    o.total_price,
    p.unit,
    o.status,
    o.created_at
FROM orders o
INNER JOIN products p ON o.product_id = p.id
LEFT JOIN order_items oi ON oi.order_id = o.id
WHERE o.product_id IS NOT NULL AND oi.id IS NULL;

-- 5. Migrate existing payments for historical orders
INSERT INTO payments (order_id, buyer_id, amount, payment_method, payment_status, created_at)
SELECT
    o.id AS order_id,
    o.buyer_id,
    o.total_price AS amount,
    'cod' AS payment_method,
    CASE WHEN o.status = 'delivered' THEN 'completed' ELSE 'pending' END AS payment_status,
    o.created_at
FROM orders o
LEFT JOIN payments pay ON pay.order_id = o.id
WHERE pay.id IS NULL;
