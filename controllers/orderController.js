import Order, { CANCEL_REASONS } from '../models/Order.js';
import Restaurant from '../models/Restaurant.js';
import MenuItem from '../models/MenuItem.js';
import Driver from '../models/Driver.js';
import { httpError, pick, parseSort } from '../utils/http.js';

const FINAL_STATUSES = ['delivered', 'cancelled'];
const isFinal = (status) => FINAL_STATUSES.includes(status);

const releaseDriver = async (driverId) => {
  if (driverId) await Driver.findByIdAndUpdate(driverId, { isAvailable: true });
};

const findOrderOr404 = async (id) => {
  const order = await Order.findById(id);
  if (!order) throw httpError(404, 'Order not found');
  return order;
};


export const placeOrder = async (req, res) => {
  const body = req.body || {};

  if (!body.restaurant) throw httpError(400, 'Restaurant is required');
  const restaurant = await Restaurant.findById(body.restaurant);
  if (!restaurant) throw httpError(404, 'Restaurant not found');
  if (!restaurant.isOpen) throw httpError(400, 'Restaurant is closed');

  // 8 to 15 digits, optional leading +; spaces and dashes are allowed
  const phoneDigits = String(body.customerPhone || '').replace(/[\s-]/g, '');
  if (!/^\+?\d{8,15}$/.test(phoneDigits)) throw httpError(400, 'Enter a valid phone number');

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
    ...pick(body, ['customerName', 'customerPhone', 'orderType', 'deliveryAddress']),
    user: req.user.id,
    restaurant: restaurant._id,
    items,
  });

  // give delivery orders a free driver right away (pick-up orders need none)
  if (order.orderType === 'delivery') {
    const driver = await Driver.findOneAndUpdate({ isAvailable: true }, { isAvailable: false });
    if (driver) {
      order.driver = driver._id;
      await order.save();
      await order.populate('driver', 'name phone vehicle');
    }
  }

  res.status(201).json({ success: true, data: order });
};

export const listOrders = async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.restaurant) filter.restaurant = req.query.restaurant;
  if (req.query.mine === 'true') {
    filter.user = req.user.id;
    filter.hiddenByCustomer = { $ne: true };
  }

  const sort = parseSort(req.query.sort, ['createdAt', 'total', 'status'], { createdAt: -1 });

  const query = Order.find(filter).sort(sort);
  query.populate('driver', 'name phone vehicle');
  const orders = await query;
  res.json({ success: true, count: orders.length, data: orders });
};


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

// Customer removes a finished order from their own list (the record itself is kept)
export const hideOrder = async (req, res) => {
  const order = await findOrderOr404(req.params.id);
  if (String(order.user) !== req.user.id) throw httpError(403, 'You can only remove your own orders');
  if (!isFinal(order.status)) throw httpError(400, 'Only delivered or cancelled orders can be removed');

  order.hiddenByCustomer = true;
  await order.save();

  res.json({ success: true, data: order });
};

// Customer cancels their own order, with a reason. Only allowed before the restaurant starts preparing it.
export const cancelOrder = async (req, res) => {
  const order = await findOrderOr404(req.params.id);
  if (String(order.user) !== req.user.id) throw httpError(403, 'You can only cancel your own orders');
  if (order.status !== 'pending') throw httpError(400, 'This order can no longer be cancelled');

  const reason = req.body?.reason;
  const note = String(req.body?.note || '').trim().slice(0, 300);
  if (!CANCEL_REASONS.includes(reason)) throw httpError(400, 'Choose a reason for cancelling');
  if (reason === 'other' && !note) throw httpError(400, 'Please describe the reason');

  order.status = 'cancelled';
  order.cancelReason = reason;
  order.cancelNote = note;
  await order.save();

  await releaseDriver(order.driver);

  res.json({ success: true, data: order });
};

export const assignDriver = async (req, res) => {
  const order = await findOrderOr404(req.params.id);
  const driverId = req.body?.driver;

  if (!driverId) throw httpError(400, 'driver is required');
  if (isFinal(order.status)) throw httpError(400, `Order is already ${order.status}`);

  if (order.orderType === 'pickup') throw httpError(400, 'Pick-up orders do not need a driver');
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