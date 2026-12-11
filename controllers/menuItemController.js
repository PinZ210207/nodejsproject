import MenuItem from '../models/MenuItem.js';
import Restaurant from '../models/Restaurant.js';
import { httpError, pick, parseSort } from '../utils/http.js';

export const listMenuItems = async (req, res) => {
  const filter = {};
  if (req.query.restaurant) filter.restaurant = req.query.restaurant;
  if (req.query.isAvailable !== undefined) filter.isAvailable = req.query.isAvailable === 'true';

  const sort = parseSort(req.query.sort, ['name', 'price', 'createdAt'], { createdAt: -1 });

  const items = await MenuItem.find(filter).sort(sort);
  res.json({ success: true, count: items.length, data: items });
};

export const getMenuItem = async (req, res) => {
  const item = await MenuItem.findById(req.params.id);
  if (!item) throw httpError(404, 'Menu item not found');
  res.json({ success: true, data: item });
};

export const createMenuItem = async (req, res) => {
  const body = req.body || {};

  if (body.restaurant) {
    const restaurant = await Restaurant.findById(body.restaurant);
    if (!restaurant) throw httpError(404, 'Restaurant not found');
  }

  const item = await MenuItem.create(
    pick(body, ['name', 'description', 'price', 'restaurant', 'isAvailable'])
  );
  res.status(201).json({ success: true, data: item });
};

export const updateMenuItem = async (req, res) => {
  const item = await MenuItem.findByIdAndUpdate(
    req.params.id,
    pick(req.body, ['name', 'description', 'price', 'isAvailable']),
    { new: true, runValidators: true }
  );
  if (!item) throw httpError(404, 'Menu item not found');
  res.json({ success: true, data: item });
};

export const deleteMenuItem = async (req, res) => {
  const item = await MenuItem.findByIdAndDelete(req.params.id);
  if (!item) throw httpError(404, 'Menu item not found');
  res.json({ success: true, data: item });
};
