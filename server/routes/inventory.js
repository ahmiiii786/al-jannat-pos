const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Naya route jo products table se data uthaye ga
router.get('/all', async (req, res) => {
  try {
    const connection = await db.getConnection();
    // Yahan humne 'inventory' ki jagah 'products' table select ki hai
    const [rows] = await connection.execute(
      'SELECT * FROM products'
    );
    connection.release();
    res.json(rows);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/update', async (req, res) => {
  const { product_id, location_id, quantity_change } = req.body;

  if (!product_id || !location_id || quantity_change === undefined) {
    return res.status(400).json({ error: 'Missing required fields: product_id, location_id, quantity_change' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [productRows] = await connection.execute(
      'SELECT id FROM products WHERE id = ?',
      [product_id]
    );
    if (productRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Product not found' });
    }

    const [result] = await connection.execute(
      'UPDATE inventory SET stock_quantity = stock_quantity + ? WHERE product_id = ? AND location_id = ?',
      [quantity_change, product_id, location_id]
    );

    if (result.affectedRows === 0) {
      await connection.execute(
        'INSERT INTO inventory (product_id, location_id, stock_quantity) VALUES (?, ?, ?)',
        [product_id, location_id, quantity_change]
      );
    }

    await connection.commit();
    res.json({ message: 'Inventory updated successfully' });
  } catch (error) {
    await connection.rollback();
    console.error('Transaction failed:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    connection.release();
  }
});

module.exports = router;