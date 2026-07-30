const shippingRepository = require("./shipping.repository");

/**
 * Dispatch Single Order
 */
const dispatchOrder = async (order) => {

  const shipment =
    await shippingRepository.getShipmentByOrderId(
      order.order_id
    );

  if (shipment) {
    return {
      success: false,
      message: "Shipment already exists",
    };
  }

  await shippingRepository.createShipment(order);

  await shippingRepository.updateOrderStatus(
    order.order_id,
    "SHIPPED"
  );

  return {
    success: true,
    message: "Order shipped successfully",
  };
};

/**
 * Dispatch All Placed Orders
 */
const dispatchPlacedOrders = async () => {

  const orders =
    await shippingRepository.getPlacedOrders();

  for (const order of orders) {

    await dispatchOrder(order);

  }

  return {
    success: true,
    message: `${orders.length} order(s) dispatched`,
  };
};

module.exports = {
  dispatchOrder,
  dispatchPlacedOrders,
};
