// backend/tests/system.test.js
const Coordinator = require('../src/coordinator/coordinator.service');
const { orderPool, inventoryPool, shippingPool } = require('../src/config/db');

describe('Order Processing System Tests (D3)', () => {

  // Test T1: Both steps succeed -> Placed
  test('T1: Both steps succeed -> Order ends Placed', async () => {
    const testOrder = {
      order_id: `TEST_T1_${Date.now()}`,
      sku: 'GIZMO-PRO',
      qty: 1,
      amount: 100,
      fail_at: null,
      comp_fail_at: null
    };

    const result = await Coordinator.processOrder(testOrder);

    expect(result.status).toBe('Placed');

    const [rows] = await orderPool.query('SELECT status FROM orders WHERE order_id = ?', [testOrder.order_id]);
    expect(rows[0].status).toBe('Placed');
  });

  // Test T2: Forward step fails -> Undo -> Cancelled
  test('T2: Forward step fails -> Undo completed step -> Order ends Cancelled', async () => {
    const testOrder = {
      order_id: `TEST_T2_${Date.now()}`,
      sku: 'GIZMO-PRO',
      qty: 1,
      amount: 100,
      fail_at: 'inventory', // Simulate failure at inventory step
      comp_fail_at: null
    };

    const result = await Coordinator.processOrder(testOrder);

    expect(result.status).toBe('Cancelled');

    const [rows] = await orderPool.query('SELECT status FROM orders WHERE order_id = ?', [testOrder.order_id]);
    expect(rows[0].status).toBe('Cancelled');
  });

  // Test T3: Idempotency (Never execute step twice under retries)
  test('T3: Retried step is not executed twice (Idempotency)', async () => {
    const orderId = `TEST_T3_${Date.now()}`;
    const sku = 'GIZMO-PRO';

    // First execution
    await inventoryPool.query(
      'INSERT INTO stock_reservations (order_id, sku, qty, status) VALUES (?, ?, ?, ?)',
      [orderId, sku, 1, 'RESERVED']
    );

    // Duplicate attempt (simulating lost reply / retry)
    const [duplicateAttempt] = await inventoryPool.query(
      'INSERT IGNORE INTO stock_reservations (order_id, sku, qty, status) VALUES (?, ?, ?, ?)',
      [orderId, sku, 1, 'RESERVED']
    );

    // Affected rows should be 0 because UNIQUE constraint uq_order_sku blocked duplicate
    expect(duplicateAttempt.affectedRows).toBe(0);
  });

  // Test T4: Exactly one dispatch entry per Placed order
  test('T4: Every Placed order gets exactly one dispatch entry', async () => {
    const orderId = `TEST_T4_${Date.now()}`;

    // First dispatch insertion
    await shippingPool.query('INSERT IGNORE INTO shipments (order_id) VALUES (?)', [orderId]);
    
    // Duplicate dispatch attempt
    await shippingPool.query('INSERT IGNORE INTO shipments (order_id) VALUES (?)', [orderId]);

    const [shipments] = await shippingPool.query(
      'SELECT COUNT(*) as count FROM shipments WHERE order_id = ?',
      [orderId]
    );

    expect(shipments[0].count).toBe(1);
  });

});