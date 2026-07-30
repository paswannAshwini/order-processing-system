// backend/src/coordinator/coordinator.service.js
const OrderService = require('../modules/order/order.service');
const InventoryService = require('../modules/inventory/inventory.service');
const { orderPool } = require('../config/db');

const delay = (ms) => new Promise(res => setTimeout(res, ms));

class Coordinator {
  /**
   * Wrapper to execute a step with 3 retries (1s wait) and a 5-second timeout (R4).
   * Fixed: Clears timeoutId on success/failure to prevent open handle memory leaks in Jest.
   */
  static async executeWithRetryAndTimeout(orderId, serviceName, stepName, fn) {
    let attempt = 0;
    let lastError = null;

    while (attempt <= 3) {
      let timeoutId;
      try {
        const timeoutPromise = new Promise((_, reject) => {
          timeoutId = setTimeout(() => reject(new Error('Timeout exceeded (5s)')), 5000);
        });

        await Promise.race([fn(), timeoutPromise]);
        clearTimeout(timeoutId); // Clear timer on step completion
        
        await OrderService.logStep(orderId, serviceName, stepName, 'SUCCESS', attempt, null);
        return true; 
      } catch (error) {
        clearTimeout(timeoutId); // Clear timer on step failure
        lastError = error;
        if (attempt < 3) {
          attempt++;
          await delay(1000);
        } else {
          break;
        }
      }
    }

    await OrderService.logStep(orderId, serviceName, stepName, 'FAILED', attempt, lastError?.message || 'Failed');
    return false;
  }

  /**
   * Main workflow for a single order (Satisfies R1, R2, R3, R5, R7).
   */
  static async processOrder(orderData) {
    const { order_id, sku, qty, fail_at, comp_fail_at } = orderData;

    // Rule R1: Parallel forward steps
    const orderPromise = this.executeWithRetryAndTimeout(
      order_id, 'order_service', 'create_order',
      () => OrderService.createOrder(orderData)
    );
    
    const inventoryPromise = this.executeWithRetryAndTimeout(
      order_id, 'inventory_service', 'reserve_stock',
      () => InventoryService.reserveStock(order_id, sku, qty, fail_at)
    );

    const [orderSuccess, inventorySuccess] = await Promise.all([orderPromise, inventoryPromise]);

    // Rule R2: Both succeed -> Placed
    if (orderSuccess && inventorySuccess) {
      await OrderService.updateOrderStatus(order_id, 'Placed', orderData);
      return { order_id, status: 'Placed' };
    }

    // Rule R3: Undo on failure
    let orderUndoSuccess = true;
    let inventoryUndoSuccess = true;

    if (orderSuccess && !inventorySuccess) {
      orderUndoSuccess = await this.executeWithRetryAndTimeout(
        order_id, 'order_service', 'cancel_order',
        () => OrderService.cancelOrder(order_id)
      );
    }

    if (inventorySuccess && !orderSuccess) {
      inventoryUndoSuccess = await this.executeWithRetryAndTimeout(
        order_id, 'inventory_service', 'release_stock',
        () => InventoryService.releaseStock(order_id, sku, qty, comp_fail_at)
      );
    }

    // Rule R7: Undo fails -> Needs attention
    if (!orderUndoSuccess || !inventoryUndoSuccess) {
      await OrderService.updateOrderStatus(order_id, 'Needs attention', orderData);
      return { order_id, status: 'Needs attention' };
    }

    // Rule R3: Clean undo -> Cancelled
    await OrderService.updateOrderStatus(order_id, 'Cancelled', orderData);
    return { order_id, status: 'Cancelled' };
  }

  /**
   * Rule R6: Restart Recovery
   * Finds any orders left 'In progress' during a crash and re-processes them.
   */
  static async recoverIncompleteOrders() {
    try {
      const [pendingOrders] = await orderPool.query(
        "SELECT order_id, sku, qty, amount, fail_at, comp_fail_at FROM orders WHERE status = 'In progress'"
      );

      if (pendingOrders.length > 0) {
        console.log(`[R6 Recovery] Found ${pendingOrders.length} incomplete orders. Recovering...`);
        for (const order of pendingOrders) {
          await this.processOrder(order);
        }
        console.log(`[R6 Recovery] Finished recovering pending orders.`);
      }
    } catch (err) {
      console.error('[R6 Recovery Error]', err);
    }
  }
}

module.exports = Coordinator;