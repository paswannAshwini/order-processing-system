// backend/src/app.js
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const Coordinator = require('./coordinator/coordinator.service');
const { startShippingJob } = require('./jobs/shipping.job');

const app = express();

// app.use(cors());
// FIX: Explicitly allow Angular frontend on port 4200
app.use(cors({
  origin: ['http://localhost:4200', 'http://127.0.0.1:4200'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// API Routes
app.use('/api', routes);

// Boot sequence: Recover incomplete orders (R6) and start shipping job (J1)
Coordinator.recoverIncompleteOrders();
startShippingJob();

module.exports = app;