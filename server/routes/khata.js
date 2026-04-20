const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Add Credit (Udhaar dena)
router.post('/add-credit', async (req, res) => {
    const { customer_id, amount } = req.body;
    try {
        await db.execute('UPDATE customers SET balance_khata = balance_khata + ? WHERE id = ?', [amount, customer_id]);
        res.json({ message: 'Credit added successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

// Make Payment (Udhaar wapis milna)
router.post('/make-payment', async (req, res) => {
    const { customer_id, amount } = req.body;
    try {
        await db.execute('UPDATE customers SET balance_khata = balance_khata - ? WHERE id = ?', [amount, customer_id]);
        res.json({ message: 'Payment recorded' });
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

module.exports = router;