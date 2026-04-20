require('dotenv').config();
const express = require('express');
const cors = require('cors'); // Naya module import
const db = require('./config/db');
const inventoryRoutes = require('./routes/inventory');
const ordersRoutes = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // CORS enable kiya taake Frontend connect ho sake
app.use(express.json());

// Routes
app.use('/api/inventory', inventoryRoutes);
app.use('/api/orders', ordersRoutes);

// Simple test route
app.get('/', (req, res) => {
    res.send('Al Jannat POS Backend is running!');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});