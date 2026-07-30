const { inventoryDB, orderDB } = require("../../config/db");

/**
 * Insert Inventory Data
 */
const insertInventory = async (sku, availableQty) => {
  const query = `
    INSERT INTO inventory (sku, available_qty)
    VALUES (?, ?)
    ON DUPLICATE KEY UPDATE
    available_qty = VALUES(available_qty)
  `;

  await inventoryDB.execute(query, [sku, availableQty]);
};

/**
 * Insert Order Data
 */
const insertOrder = async (order) => {
  const query = `
    INSERT INTO orders
    (
      order_id,
      sku,
      qty,
      amount,
      status,
      fail_at,
      comp_fail_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  await orderDB.execute(query, [
    order.order_id,
    order.sku,
    order.qty,
    order.amount,
   "IN_PROGRESS",
    order.fail_at,
    order.comp_fail_at
  ]);
};

module.exports = {
  insertInventory,
  insertOrder
};