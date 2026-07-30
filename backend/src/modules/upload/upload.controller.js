// backend/src/modules/upload/upload.controller.js
const fs = require('fs');
const csv = require('csv-parser');
const Coordinator = require('../../coordinator/coordinator.service');

class UploadController {
  /**
   * Stream CSV upload and process orders concurrently (Satisfies S1 & S2)
   */
  static async uploadCSV(req, res) {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a CSV file' });
    }

    const filePath = req.file.path;
    const batchSize = 25; // Concurrency limit for S2
    let currentBatch = [];
    let processedCount = 0;

    res.status(202).json({ 
      message: 'CSV processing started in background', 
      file: req.file.originalname 
    });

    const stream = fs.createReadStream(filePath).pipe(csv());

    for await (const row of stream) {
      // Map CSV columns cleanly
      const orderData = {
        order_id: row.order_id?.trim(),
        sku: row.sku?.trim(),
        qty: parseInt(row.qty, 10),
        amount: parseFloat(row.amount || 0),
        fail_at: row.fail_at?.trim() || null,
        comp_fail_at: row.comp_fail_at?.trim() || null
      };

      currentBatch.push(Coordinator.processOrder(orderData));

      if (currentBatch.length >= batchSize) {
        await Promise.all(currentBatch);
        processedCount += currentBatch.length;
        currentBatch = [];
      }
    }

    // Process remaining rows in batch
    if (currentBatch.length > 0) {
      await Promise.all(currentBatch);
      processedCount += currentBatch.length;
    }

    console.log(`[CSV Stream Complete] Total processed: ${processedCount} orders.`);

    // Clean up uploaded temp file
    fs.unlink(filePath, () => {});
  }
}

module.exports = UploadController;