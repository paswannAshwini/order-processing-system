const shippingService = require("./shipping.service");

/**
 * Dispatch All Placed Orders
 */
const dispatchOrders = async (req, res) => {
  try {
    const result = await shippingService.dispatchPlacedOrders();

    return res.status(200).json(result);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Dispatch Single Order
 */
const dispatchSingleOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = {
      order_id: orderId,
      sku: req.body.sku,
      qty: req.body.qty,
    };

    const result = await shippingService.dispatchOrder(order);

    return res.status(200).json(result);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  dispatchOrders,
  dispatchSingleOrder,
};