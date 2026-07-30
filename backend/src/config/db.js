// const mysql = require("mysql2/promise");
// require("dotenv").config();

// const orderDB = mysql.createPool({
//   host: process.env.DB_HOST,
//   user: process.env.DB_USER,
//   password: process.env.DB_PASSWORD,
//   database: process.env.ORDER_DB,
//   waitForConnections: true,
//   connectionLimit: 10
// });

// const inventoryDB = mysql.createPool({
//   host: process.env.DB_HOST,
//   user: process.env.DB_USER,
//   password: process.env.DB_PASSWORD,
//   database: process.env.INVENTORY_DB,
//   waitForConnections: true,
//   connectionLimit: 10
// });

// const shippingDB = mysql.createPool({
//   host: process.env.DB_HOST,
//   user: process.env.DB_USER,
//   password: process.env.DB_PASSWORD,
//   database: process.env.SHIPPING_DB,
//   waitForConnections: true,
//   connectionLimit: 10
// });

// module.exports = {
//   orderDB,
//   inventoryDB,
//   shippingDB
// };



// backend/src/config/db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const orderPool = mysql.createPool({ ...dbConfig, database: process.env.DB_ORDER || 'order_db' });
const inventoryPool = mysql.createPool({ ...dbConfig, database: process.env.DB_INVENTORY || 'inventory_db' });
const shippingPool = mysql.createPool({ ...dbConfig, database: process.env.DB_SHIPPING || 'shipping_db' });

module.exports = {
  orderPool,
  inventoryPool,
  shippingPool
};