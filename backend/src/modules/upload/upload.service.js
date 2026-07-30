const fs = require("fs");
const csv = require("csv-parser");
const {
  insertInventory,
  insertOrder,
} = require("./upload.repository");

/**
 * Import Inventory CSV
 */
const importInventory = (filePath) => {
  return new Promise((resolve, reject) => {
    const promises = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => {
        promises.push(
          insertInventory(
            row.sku,
            Number(row.available_qty)
          )
        );
      })
      .on("end", async () => {
        try {
          await Promise.all(promises);
          resolve({
            success: true,
            message: "Inventory imported successfully",
          });
        } catch (error) {
          reject(error);
        }
      })
      .on("error", reject);
  });
};

/**
 * Import Orders CSV
 */
const importOrders = (filePath) => {
  return new Promise((resolve, reject) => {
    const promises = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => {
        promises.push(
          insertOrder({
            order_id: row.order_id,
            sku: row.sku,
            qty: Number(row.qty),
            amount: Number(row.amount),
            fail_at: row.fail_at || null,
            comp_fail_at: row.comp_fail_at || null,
          })
        );
      })
      .on("end", async () => {
        try {
          await Promise.all(promises);

          resolve({
            success: true,
            message: "Orders imported successfully",
          });
        } catch (error) {
          reject(error);
        }
      })
      .on("error", reject);
  });
};

module.exports = {
  importInventory,
  importOrders,
};