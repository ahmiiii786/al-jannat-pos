const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.post('/checkout', async (req, res) => {
    const { customer_id, location_id, cart_items } = req.body;

    // Validate input
    if (!customer_id || !location_id || !Array.isArray(cart_items) || cart_items.length === 0) {
        return res.status(400).json({ error: 'Missing or invalid required fields: customer_id, location_id, cart_items (array)' });
    }

    for (const item of cart_items) {
        if (!item.product_id || !item.quantity || item.price === undefined) {
            return res.status(400).json({ error: 'Each cart item must have product_id, quantity, and price' });
        }
        if (item.quantity <= 0) {
            return res.status(400).json({ error: 'Quantity must be positive' });
        }
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        // Check if customer exists
        const [customerRows] = await connection.execute('SELECT id FROM customers WHERE id = ?', [customer_id]);
        if (customerRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Customer not found' });
        }

        // Check if location exists
        const [locationRows] = await connection.execute('SELECT id FROM locations WHERE id = ?', [location_id]);
        if (locationRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Location not found' });
        }

        // Calculate total amount
        let totalAmount = 0;
        for (const item of cart_items) {
            totalAmount += item.quantity * item.price;
        }

        // Insert order
        const [orderResult] = await connection.execute(
            'INSERT INTO orders (customer_id, location_id, total_amount) VALUES (?, ?, ?)',
            [customer_id, location_id, totalAmount]
        );
        const orderId = orderResult.insertId;

        // Insert order items and decrement inventory
        for (const item of cart_items) {
            // Validate product exists
            const [productRows] = await connection.execute('SELECT id FROM products WHERE id = ?', [item.product_id]);
            if (productRows.length === 0) {
                await connection.rollback();
                return res.status(404).json({ error: `Product not found: ${item.product_id}` });
            }

            // Lock inventory row and verify stock
            const [inventoryRows] = await connection.execute(
                'SELECT stock_quantity FROM inventory WHERE product_id = ? AND location_id = ? FOR UPDATE',
                [item.product_id, location_id]
            );
            if (inventoryRows.length === 0 || inventoryRows[0].stock_quantity < item.quantity) {
                await connection.rollback();
                return res.status(400).json({ error: `Insufficient stock for product ${item.product_id}` });
            }

            await connection.execute(
                'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
                [orderId, item.product_id, item.quantity, item.price]
            );

            await connection.execute(
                'UPDATE inventory SET stock_quantity = stock_quantity - ? WHERE product_id = ? AND location_id = ?',
                [item.quantity, item.product_id, location_id]
            );
        }

        await connection.commit();
        res.json({ message: 'Order processed successfully', order_id: orderId });
    } catch (error) {
        await connection.rollback();
        console.error('Transaction failed:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        connection.release();
    }
});

module.exports = router;