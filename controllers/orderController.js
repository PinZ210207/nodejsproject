import Order from '../models/Order.js';
import Restaurant from '../models/Restaurant.js';
import MenuItem from '../models/MenuItem.js';
import Driver from '../models/Driver.js';
import { httpError, pick, parseSort } from '../utils/http.js';

const FINAL_STATUSES = ['delivered', 'cancelled'];
const isFinal = (status) => FINAL_STATUSES.includes(status);

// A driver is free again once their order is finished or deleted
const releaseDriver = async (driverId) => {
  if (driverId) await Driver.findByIdAndUpdate(driverId, { isAvailable: true });
};

const findOrderOr404 = async (id) => {
  const order = await Order.findById(id);
  if (!order) throw httpError(404, 'Order not found');
  return order;
};

// POST /api/orders
// The name and price of each item are copied from the menu item, so the order keeps what the customer paid.
export const placeOrder = async (req, res) => {
  const body = req.body || {};

  if (!body.restaurant) throw httpError(400, 'Restaurant is required');
  const restaurant = await Restaurant.findById(body.restaurant);
  if (!restaurant) throw httpError(404, 'Restaurant not found');
  if (!restaurant.isOpen) throw httpError(400, 'Restaurant is closed');

  const requested = Array.isArray(body.items) ? body.items : [];
  const items = [];

  for (const line of requested) {
    if (!line?.menuItem) throw httpError(400, 'Each item needs a menuItem id');

    const menuItem = await MenuItem.findById(line.menuItem);
    if (!menuItem) throw httpError(404, `Menu item not found: ${line.menuItem}`);
    if (String(menuItem.restaurant) !== String(restaurant._id)) {
      throw httpError(400, `"${menuItem.name}" is not on this restaurant's menu`);
    }
    if (!menuItem.isAvailable) throw httpError(400, `"${menuItem.name}" is not available right now`);

    items.push({
      menuItem: menuItem._id,
      name: menuItem.name,
      price: menuItem.price,
      quantity: line.quantity,
    });
  }

  const order = await Order.create({
    ...pick(body, ['customerName', 'customerPhone']),
    restaurant: restaurant._id,
    items,
  });

  res.status(201).json({ success: true, data: order });
};

// GET /api/orders?status=pending&restaurant=<id>&sort=-createdAt
export const listOrders = async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.restaurant) filter.restaurant = req.query.restaurant;

  const sort = parseSort(req.query.sort, ['createdAt', 'total', 'status'], { createdAt: -1 });

  const orders = await Order.find(filter).sort(sort);
  res.json({ success: true, count: orders.length, data: orders });
};

// GET /api/orders/:id
export const getOrder = async (req, res) => {
  const order = await findOrderOr404(req.params.id);
  res.json({ success: true, data: order });
};

export const updateOrderStatus = async (req, res) => {
  const order = await findOrderOr404(req.params.id);
  const status = req.body?.status;

  if (!status) throw httpError(400, 'status is required');
  if (isFinal(order.status)) throw httpError(400, `Order is already ${order.status}`);

  order.status = status;
  await order.save(); 

  if (isFinal(order.status)) await releaseDriver(order.driver);

  res.json({ success: true, data: order });
};

export const assignDriver = async (req, res) => {
  const order = await findOrderOr404(req.params.id);
  const driverId = req.body?.driver;

  if (!driverId) throw httpError(400, 'driver is required');
  if (isFinal(order.status)) throw httpError(400, `Order is already ${order.status}`);

  const driver = await Driver.findById(driverId);
  if (!driver) throw httpError(404, 'Driver not found');

  const alreadyAssigned = order.driver && String(order.driver) === String(driver._id);
  if (!alreadyAssigned && !driver.isAvailable) throw httpError(400, 'Driver is not available');

  if (order.driver && !alreadyAssigned) await releaseDriver(order.driver);

  order.driver = driver._id;
  await order.save();
  await Driver.findByIdAndUpdate(driver._id, { isAvailable: false });

  res.json({ success: true, data: order });
};

export const deleteOrder = async (req, res) => {
  const order = await Order.findByIdAndDelete(req.params.id);
  if (!order) throw httpError(404, 'Order not found');

  if (!isFinal(order.status)) await releaseDriver(order.driver);

  res.json({ success: true, data: order });
};
