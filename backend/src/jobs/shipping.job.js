// backend/src/jobs/shipping.job.js
const cron = require('node-cron');
const { orderPool, shippingPool } = require('../config/db');

function startShippingJob() {
  // Runs every 5 seconds for fast demo execution (Configurable, satisfies J1)
  cron.schedule('*/5 * * * * *', async () => {
    try {
      // 1. Fetch orders in 'Placed' status
      const [placedOrders] = await orderPool.query(
        "SELECT order_id FROM orders WHERE status = 'Placed' LIMIT 50"
      );

      for (const order of placedOrders) {
        const orderId = order.order_id;

        const shippingConnection = await shippingPool.getConnection();
        try {
          await shippingConnection.beginTransaction();

          // Rule J2: UNIQUE constraint on order_id ensures exactly one dispatch entry
          const [inserted] = await shippingConnection.query(
            'INSERT IGNORE INTO shipments (order_id) VALUES (?)',
            [orderId]
          );

          if (inserted.affectedRows > 0) {
            // Update order status to Shipped in order_db
            await orderPool.query(
              "UPDATE orders SET status = 'Shipped' WHERE order_id = ? AND status = 'Placed'",
              [orderId]
            );
          }

          await shippingConnection.commit();
        } catch (err) {
          await shippingConnection.rollback();
          console.error(`[Shipping Job Error] Order ${orderId}:`, err.message);
        } finally {
          shippingConnection.release();
        }
      }
    } catch (error) {
      console.error('[Shipping Job Execution Error]', error.message);
    }
  });

  console.log('[Job Service] Shipping dispatch cron job scheduled (every 5 seconds).');
}

module.exports = { startShippingJob };