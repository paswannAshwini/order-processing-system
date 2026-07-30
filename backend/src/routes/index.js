// backend/src/routes/index.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const UploadController = require('../modules/upload/upload.controller');
const Coordinator = require('../coordinator/coordinator.service');
const { orderPool, inventoryPool } = require('../config/db');

// Multer storage setup for CSV file uploads
const upload = multer({ dest: path.join(__dirname, '../../uploads/') });

// Route 1: Bulk CSV Upload (S1, S2, S3)
router.post('/upload', upload.single('file'), UploadController.uploadCSV);

// Route 2: Get all orders with pagination and filtering for Angular UI (D1)
router.get('/orders', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const [orders] = await orderPool.query(
      'SELECT * FROM orders ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );

    const [[{ total }]] = await orderPool.query('SELECT COUNT(*) as total FROM orders');

    res.json({
      orders,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Route 3: Get order detail with execution logs for side panel/accordion (D1, R8)
router.get('/orders/:id', async (req, res) => {
  try {
    const orderId = req.params.id;
    const [orders] = await orderPool.query('SELECT * FROM orders WHERE order_id = ?', [orderId]);
    
    if (!orders.length) return res.status(404).json({ error: 'Order not found' });

    const [logs] = await orderPool.query(
      'SELECT * FROM order_logs WHERE order_id = ? ORDER BY id ASC',
      [orderId]
    );

    res.json({ order: orders[0], logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Route 4: Manual Retry for 'Needs attention' orders (R7, D1)
router.post('/orders/:id/retry', async (req, res) => {
  try {
    const orderId = req.params.id;
    const [orders] = await orderPool.query('SELECT * FROM orders WHERE order_id = ?', [orderId]);

    if (!orders.length) return res.status(404).json({ error: 'Order not found' });

    const result = await Coordinator.processOrder(orders[0]);
    res.json({ message: 'Order retried', result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Route 5: View Inventory stock levels
router.get('/inventory', async (req, res) => {
  try {
    const [inventory] = await inventoryPool.query('SELECT * FROM inventory');
    res.json(inventory);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;