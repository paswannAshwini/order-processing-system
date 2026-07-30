const { shippingDB, orderDB } = require("../../config/db");

/**
 * Create Shipment
 */
const createShipment = async (order) => {

  const query = `
    INSERT INTO shipments
    (
      order_id,
      sku,
      qty,
      status
    )
    VALUES (?, ?, ?, ?)
  `;

  await shippingDB.execute(query, [
    order.order_id,
    order.sku,
    order.qty,
    "SHIPPED",
  ]);
};

/**
 * Update Order Status
 */
const updateOrderStatus = async (orderId, status) => {

  await orderDB.execute(
    `
    UPDATE orders
    SET
      status = ?,
      updated_at = NOW()
    WHERE order_id = ?
    `,
    [status, orderId]
  );

};

/**
 * Get Placed Orders
 */
const getPlacedOrders = async () => {

  const [rows] = await orderDB.execute(
    `
    SELECT *
    FROM orders
    WHERE status = 'PLACED'
    `
  );

  return rows;
};

/**
 * Get Shipment By Order ID
 */
const getShipmentByOrderId = async (orderId) => {

  const [rows] = await shippingDB.execute(
    `
    SELECT *
    FROM shipments
    WHERE order_id = ?
    `,
    [orderId]
  );

  return rows[0];
};

module.exports = {
  createShipment,
  updateOrderStatus,
  getPlacedOrders,
  getShipmentByOrderId,
};