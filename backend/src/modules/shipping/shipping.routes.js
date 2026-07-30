const express = require("express");

const {
  dispatchOrders,
  dispatchSingleOrder,
} = require("./shipping.controller");

const router = express.Router();

/**
 * Dispatch All Orders
 */
router.post("/dispatch", dispatchOrders);

/**
 * Dispatch Single Order
 */
router.post("/:orderId/dispatch", dispatchSingleOrder);

module.exports = router;