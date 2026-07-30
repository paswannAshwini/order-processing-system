// backend/src/modules/inventory/inventory.service.js
const { inventoryPool } = require('../../config/db');

class InventoryService {
  /**
   * Forward Step: Reserve Stock
   * Rule R5: Idempotent - Never set aside stock twice.
   */
  static async reserveStock(orderId, sku, qty, failAtMark) {
    // Deterministic failure check for CSV bulk test (R5 / Section 5)
    if (failAtMark === 'inventory') {
      throw new Error('Simulated Inventory Forward Step Failure');
    }

    const connection = await inventoryPool.getConnection();
    try {
      await connection.beginTransaction();

      // Check if already reserved (Idempotency check)
      const [existing] = await connection.query(
        'SELECT status FROM stock_reservations WHERE order_id = ? AND sku = ?',
        [orderId, sku]
      );

      if (existing.length > 0) {
        await connection.commit();
        return { success: true, message: 'Stock already reserved (idempotent)' };
      }

      // Check available stock
      const [stock] = await connection.query(
        'SELECT available_qty FROM inventory WHERE sku = ? FOR UPDATE',
        [sku]
      );

      if (!stock.length || stock[0].available_qty < qty) {
        throw new Error(`Insufficient stock for SKU: ${sku}`);
      }

      // Reserve stock
      await connection.query(
        'UPDATE inventory SET available_qty = available_qty - ?, reserved_qty = reserved_qty + ? WHERE sku = ?',
        [qty, qty, sku]
      );

      // Record reservation in ledger
      await connection.query(
        'INSERT INTO stock_reservations (order_id, sku, qty, status) VALUES (?, ?, ?, "RESERVED")',
        [orderId, sku, qty]
      );

      await connection.commit();
      return { success: true, message: 'Stock reserved successfully' };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Compensation Step: Release Stock (Undo)
   * Rule R3 & R5: Put stock back and mark reservation RELEASED
   */
  static async releaseStock(orderId, sku, qty, compFailAtMark) {
    // Deterministic undo failure check for CSV bulk test (Section 5)
    if (compFailAtMark === 'inventory') {
      throw new Error('Simulated Inventory Compensation Step Failure');
    }

    const connection = await inventoryPool.getConnection();
    try {
      await connection.beginTransaction();

      const [existing] = await connection.query(
        'SELECT status FROM stock_reservations WHERE order_id = ? AND sku = ?',
        [orderId, sku]
      );

      if (!existing.length || existing[0].status === 'RELEASED') {
        await connection.commit();
        return { success: true, message: 'Stock already released or not reserved (idempotent)' };
      }

      // Return stock
      await connection.query(
        'UPDATE inventory SET available_qty = available_qty + ?, reserved_qty = GREATEST(0, reserved_qty - ?) WHERE sku = ?',
        [qty, qty, sku]
      );

      // Update reservation status
      await connection.query(
        'UPDATE stock_reservations SET status = "RELEASED" WHERE order_id = ? AND sku = ?',
        [orderId, sku]
      );

      await connection.commit();
      return { success: true, message: 'Stock released successfully' };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = InventoryService;