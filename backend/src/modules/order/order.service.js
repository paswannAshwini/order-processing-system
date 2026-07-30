// backend/src/modules/order/order.service.js
const { orderPool } = require('../../config/db');

class OrderService {
  /**
   * Forward Step: Create Order
   * Rule R5: Idempotent - Never create the same order twice.
   */
  static async createOrder(orderData) {
    // Deterministic failure check for CSV bulk test (Section 5)
    if (orderData.fail_at === 'order') {
      throw new Error('Simulated Order Forward Step Failure');
    }

    const { order_id, sku, qty, amount, fail_at, comp_fail_at } = orderData;
    
    // Insert order (defaults to 'In progress' per schema). 
    // ON DUPLICATE KEY ensures idempotency (R5).
    await orderPool.query(
      `INSERT INTO orders (order_id, sku, qty, amount, fail_at, comp_fail_at, status) 
       VALUES (?, ?, ?, ?, ?, ?, 'In progress')
       ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
      [order_id, sku, qty, amount, fail_at || null, comp_fail_at || null]
    );

    return { success: true, message: 'Order step created successfully' };
  }

  /**
   * Compensation Step: Cancel Order (Undo)
   * Rule R5: Idempotent - Never cancel the same order twice.
   */
  static async cancelOrder(orderId) {
    // Check for simulated compensation failure (Section 5)
    const [rows] = await orderPool.query('SELECT comp_fail_at, status FROM orders WHERE order_id = ?', [orderId]);
    
    if (rows.length > 0) {
      if (rows[0].comp_fail_at === 'order') {
        throw new Error('Simulated Order Compensation Step Failure');
      }
      if (rows[0].status === 'Cancelled') {
        return { success: true, message: 'Order already cancelled (idempotent)' };
      }
    }

    await orderPool.query('UPDATE orders SET status = "Cancelled" WHERE order_id = ?', [orderId]);
    return { success: true, message: 'Order cancelled successfully' };
  }

  /**
   * Update the final status of an order (Placed, Cancelled, Needs attention)
   */
  static async updateOrderStatus(orderId, status, orderData = {}) {
    // Using ON DUPLICATE KEY ensures that even if the initial creation step failed, 
    // we still record the final order status for clear traceability (R8).
    await orderPool.query(
      `INSERT INTO orders (order_id, sku, qty, amount, status) 
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status)`,
      [orderId, orderData.sku || '', orderData.qty || 0, orderData.amount || 0, status]
    );
  }

  /**
   * Rule R8: Clear record. Log step traceability.
   */
  static async logStep(orderId, serviceName, stepName, status, retryCount, message) {
    await orderPool.query(
      `INSERT INTO order_logs (order_id, service_name, step_name, status, retry_count, message) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [orderId, serviceName, stepName, status, retryCount, message || null]
    );
  }
}

module.exports = OrderService;