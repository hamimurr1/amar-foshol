<?php
/**
 * POST /api/orders/create.php
 * Creates a new multi-item (or single-item) order with strict server-side validation,
 * database transaction, stock deduction, duplicate prevention, and itemized record creation.
 */

require_once __DIR__ . '/../../config/auth.php';

handleCors();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'POST') {
    sendJsonResponse([
        'success' => false,
        'message' => 'Method Not Allowed. Only POST requests are supported.'
    ], 405);
}

try {
    $pdo = getDbConnection();
    // Enforce that only authenticated buyers can place orders
    $buyer = requireAuthenticatedRole('buyer', $pdo);
    $buyerId = (int) $buyer['id'];

    $rawBody = file_get_contents('php://input');
    $body = json_decode($rawBody, true) ?: $_POST;

    // Extract customer delivery details
    $buyerName = trim($body['buyerName'] ?? $body['buyer_name'] ?? ($buyer['fullName'] ?? ''));
    $buyerPhone = trim($body['buyerPhone'] ?? $body['buyer_phone'] ?? ($buyer['phone'] ?? ''));
    $district = trim($body['district'] ?? ($buyer['district'] ?? ''));
    $deliveryAddress = trim($body['deliveryAddress'] ?? $body['delivery_address'] ?? '');
    $paymentMethod = trim($body['paymentMethod'] ?? $body['payment_method'] ?? 'cod');

    if ($buyerName === '') {
        sendJsonResponse([
            'success' => false,
            'message' => 'Recipient name is required.'
        ], 422);
    }

    if ($buyerPhone === '') {
        sendJsonResponse([
            'success' => false,
            'message' => 'Contact phone number is required.'
        ], 422);
    }

    if ($district === '') {
        sendJsonResponse([
            'success' => false,
            'message' => 'Delivery district is required.'
        ], 422);
    }

    if ($deliveryAddress === '') {
        sendJsonResponse([
            'success' => false,
            'message' => 'Full delivery address is required.'
        ], 422);
    }

    // Parse items: support both multi-item cart { items: [...] } and legacy single { productId, quantity }
    $rawItems = [];
    if (!empty($body['items']) && is_array($body['items'])) {
        $rawItems = $body['items'];
    } elseif (!empty($body['productId']) || !empty($body['product_id'])) {
        $pId = (int) ($body['productId'] ?? $body['product_id']);
        $qty = (float) ($body['quantity'] ?? 1.0);
        $rawItems = [['productId' => $pId, 'quantity' => $qty]];
    }

    if (empty($rawItems)) {
        sendJsonResponse([
            'success' => false,
            'message' => 'Your shopping cart is empty. Please add products before checking out.'
        ], 422);
    }

    // Consolidate duplicate product entries within the cart payload
    $consolidatedItems = [];
    foreach ($rawItems as $item) {
        $pId = (int) ($item['productId'] ?? $item['product_id'] ?? 0);
        $qty = (float) ($item['quantity'] ?? 0);

        if ($pId <= 0) {
            continue;
        }
        if ($qty <= 0) {
            sendJsonResponse([
                'success' => false,
                'message' => 'Invalid quantity specified for one or more items.'
            ], 422);
        }

        if (isset($consolidatedItems[$pId])) {
            $consolidatedItems[$pId] += $qty;
        } else {
            $consolidatedItems[$pId] = $qty;
        }
    }

    if (empty($consolidatedItems)) {
        sendJsonResponse([
            'success' => false,
            'message' => 'No valid products in order request.'
        ], 422);
    }

    // Begin Database Transaction
    $pdo->beginTransaction();

    // Verify each product exists, lock row FOR UPDATE, check stock, and calculate backend totals
    $validatedOrderItems = [];
    $orderGrandTotal = 0.0;

    $productQuery = $pdo->prepare("
        SELECT id, name, price, farmer_id, stock_quantity, unit
        FROM products
        WHERE id = :id
        FOR UPDATE
    ");

    foreach ($consolidatedItems as $productId => $orderQty) {
        $productQuery->execute(['id' => $productId]);
        $prod = $productQuery->fetch();

        if (!$prod) {
            $pdo->rollBack();
            sendJsonResponse([
                'success' => false,
                'message' => "Product ID {$productId} was not found in the catalog."
            ], 404);
        }

        $availableStock = (float) $prod['stock_quantity'];
        if ($availableStock <= 0) {
            $pdo->rollBack();
            sendJsonResponse([
                'success' => false,
                'message' => "Sorry, '{$prod['name']}' is currently out of stock."
            ], 422);
        }

        if ($orderQty > $availableStock) {
            $pdo->rollBack();
            sendJsonResponse([
                'success' => false,
                'message' => "Insufficient stock for '{$prod['name']}'. Requested: {$orderQty} {$prod['unit']}, available: {$availableStock} {$prod['unit']}."
            ], 422);
        }

        // Always compute totals on server using verified DB prices
        $unitPrice = (float) $prod['price'];
        $itemTotal = round($unitPrice * $orderQty, 2);
        $orderGrandTotal = round($orderGrandTotal + $itemTotal, 2);

        $validatedOrderItems[] = [
            'productId' => (int) $prod['id'],
            'farmerId' => (int) $prod['farmer_id'],
            'productName' => $prod['name'],
            'unit' => $prod['unit'],
            'unitPrice' => $unitPrice,
            'quantity' => $orderQty,
            'totalPrice' => $itemTotal
        ];
    }

    // Duplicate submission check: reject identical order created within the last 15 seconds
    $recentDuplicateQuery = $pdo->prepare("
        SELECT id, created_at
        FROM orders
        WHERE buyer_id = :buyer_id
          AND total_price = :total_price
          AND created_at >= (NOW() - INTERVAL 15 SECOND)
        ORDER BY id DESC
        LIMIT 1
    ");
    $recentDuplicateQuery->execute([
        'buyer_id' => $buyerId,
        'total_price' => $orderGrandTotal
    ]);
    $recentOrder = $recentDuplicateQuery->fetch();

    if ($recentOrder) {
        $pdo->rollBack();
        sendJsonResponse([
            'success' => false,
            'message' => 'Duplicate order detected. An identical order was already submitted a few moments ago.',
            'orderId' => (int) $recentOrder['id']
        ], 409);
    }

    // 1. Insert Master Order record into orders table
    // For backwards compatibility, if single item, also populate legacy product_id & farmer_id columns
    $firstItem = $validatedOrderItems[0];
    $singleProductId = count($validatedOrderItems) === 1 ? $firstItem['productId'] : null;
    $singleFarmerId = count($validatedOrderItems) === 1 ? $firstItem['farmerId'] : null;
    $singleQty = count($validatedOrderItems) === 1 ? $firstItem['quantity'] : null;

    $orderInsertStmt = $pdo->prepare("
        INSERT INTO orders (
            buyer_id, buyer_name, buyer_phone, district, delivery_address,
            product_id, farmer_id, quantity, total_price, status, payment_method, payment_status, created_at
        ) VALUES (
            :buyer_id, :buyer_name, :buyer_phone, :district, :delivery_address,
            :product_id, :farmer_id, :quantity, :total_price, 'pending', :payment_method, 'unpaid', NOW()
        )
    ");

    $orderInsertStmt->execute([
        'buyer_id' => $buyerId,
        'buyer_name' => $buyerName,
        'buyer_phone' => $buyerPhone,
        'district' => $district,
        'delivery_address' => $deliveryAddress,
        'product_id' => $singleProductId,
        'farmer_id' => $singleFarmerId,
        'quantity' => $singleQty,
        'total_price' => $orderGrandTotal,
        'payment_method' => $paymentMethod
    ]);

    $orderId = (int) $pdo->lastInsertId();

    // 2. Insert Itemized Records into order_items and safely deduct inventory
    $itemInsertStmt = $pdo->prepare("
        INSERT INTO order_items (
            order_id, product_id, farmer_id, product_name, unit_price, quantity, total_price, unit, status, created_at
        ) VALUES (
            :order_id, :product_id, :farmer_id, :product_name, :unit_price, :quantity, :total_price, :unit, 'pending', NOW()
        )
    ");

    $stockDeductStmt = $pdo->prepare("
        UPDATE products
        SET stock_quantity = stock_quantity - :deduct_qty
        WHERE id = :product_id AND stock_quantity >= :check_qty
    ");

    foreach ($validatedOrderItems as $item) {
        $itemInsertStmt->execute([
            'order_id' => $orderId,
            'product_id' => $item['productId'],
            'farmer_id' => $item['farmerId'],
            'product_name' => $item['productName'],
            'unit_price' => $item['unitPrice'],
            'quantity' => $item['quantity'],
            'total_price' => $item['totalPrice'],
            'unit' => $item['unit']
        ]);

        $stockDeductStmt->execute([
            'deduct_qty' => $item['quantity'],
            'product_id' => $item['productId'],
            'check_qty' => $item['quantity']
        ]);

        if ($stockDeductStmt->rowCount() === 0) {
            $pdo->rollBack();
            sendJsonResponse([
                'success' => false,
                'message' => "Failed to reserve stock for '{$item['productName']}'. Stock may have just been purchased by another buyer."
            ], 409);
        }
    }

    // 3. Insert Payment Audit Record
    $paymentStmt = $pdo->prepare("
        INSERT INTO payments (
            order_id, buyer_id, amount, payment_method, payment_status, created_at
        ) VALUES (
            :order_id, :buyer_id, :amount, :payment_method, 'pending', NOW()
        )
    ");
    $paymentStmt->execute([
        'order_id' => $orderId,
        'buyer_id' => $buyerId,
        'amount' => $orderGrandTotal,
        'payment_method' => $paymentMethod
    ]);

    // Commit Transaction safely
    $pdo->commit();

    sendJsonResponse([
        'success' => true,
        'message' => 'Order placed successfully!',
        'data' => [
            'orderId' => $orderId,
            'orderNumber' => 'ORD-' . str_pad((string)$orderId, 6, '0', STR_PAD_LEFT),
            'buyerName' => $buyerName,
            'buyerPhone' => $buyerPhone,
            'district' => $district,
            'deliveryAddress' => $deliveryAddress,
            'totalAmount' => $orderGrandTotal,
            'itemCount' => count($validatedOrderItems),
            'paymentMethod' => $paymentMethod,
            'status' => 'pending',
            'items' => $validatedOrderItems
        ]
    ], 201);

} catch (Exception $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log("Error in orders/create.php: " . $e->getMessage());
    sendJsonResponse([
        'success' => false,
        'message' => 'Order creation failed: ' . $e->getMessage()
    ], 500);
}
