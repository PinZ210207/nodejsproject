import Driver from '../models/Driver.js';
import Order from '../models/Order.js';
import { httpError, pick, parseSort } from '../utils/http.js';

// GET /api/drivers?isAvailable=true&sort=name
export const listDrivers = async (req, res) => {
  const filter = {};
  if (req.query.isAvailable !== undefined) filter.isAvailable = req.query.isAvailable === 'true';

  const sort = parseSort(req.query.sort, ['name', 'createdAt'], { createdAt: -1 });

  const drivers = await Driver.find(filter).sort(sort);
  res.json({ success: true, count: drivers.length, data: drivers });
};

// GET /api/drivers/:id
export const getDriver = async (req, res) => {
  const driver = await Driver.findById(req.params.id);
  if (!driver) throw httpError(404, 'Driver not found');
  res.json({ success: true, data: driver });
};

// POST /api/drivers
export const createDriver = async (req, res) => {
  const driver = await Driver.create(pick(req.body, ['name', 'phone', 'vehicle', 'isAvailable']));
  res.status(201).json({ success: true, data: driver });
};

// PATCH /api/drivers/:id
export const updateDriver = async (req, res) => {
  const driver = await Driver.findByIdAndUpdate(
    req.params.id,
    pick(req.body, ['name', 'phone', 'vehicle', 'isAvailable']),
    { new: true, runValidators: true }
  );
  if (!driver) throw httpError(404, 'Driver not found');
  res.json({ success: true, data: driver });
};

// DELETE /api/drivers/:id
export const deleteDriver = async (req, res) => {
  const busy = await Order.exists({
    driver: req.params.id,
    status: { $in: ['pending', 'preparing'] },
  });
  if (busy) throw httpError(400, 'Driver is on an order that is not finished yet');

  const driver = await Driver.findByIdAndDelete(req.params.id);
  if (!driver) throw httpError(404, 'Driver not found');

  res.json({ success: true, data: driver });
};
