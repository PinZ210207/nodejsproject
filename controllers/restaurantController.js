import Restaurant from '../models/Restaurant.js';
import MenuItem from '../models/MenuItem.js';
import Review from '../models/Review.js';
import { httpError, pick, parseSort, parsePagination } from '../utils/http.js';

const findRestaurantOr404 = async (id) => {
  const restaurant = await Restaurant.findById(id);
  if (!restaurant) throw httpError(404, 'Restaurant not found');
  return restaurant;
};


export const listRestaurants = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);

  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.isOpen !== undefined) filter.isOpen = req.query.isOpen === 'true';

  const sort = parseSort(req.query.sort, ['name', 'rating', 'createdAt'], { createdAt: -1 });

  const [restaurants, total] = await Promise.all([
    Restaurant.find(filter).sort(sort).skip(skip).limit(limit),
    Restaurant.countDocuments(filter),
  ]);

  res.json({ success: true, page, limit, total, count: restaurants.length, data: restaurants });
};

export const getRestaurant = async (req, res) => {
  const restaurant = await findRestaurantOr404(req.params.id);
  res.json({ success: true, data: restaurant });
};


export const createRestaurant = async (req, res) => {
  const restaurant = await Restaurant.create(
    pick(req.body, ['name', 'category', 'address', 'phone', 'isOpen'])
  );
  res.status(201).json({ success: true, data: restaurant });
};

export const replaceRestaurant = async (req, res) => {
  const restaurant = await findRestaurantOr404(req.params.id);
  const body = req.body || {};

  restaurant.set({
    name: body.name,
    category: body.category,
    address: body.address,
    phone: body.phone,
    isOpen: body.isOpen ?? true,
  });
  await restaurant.save();

  res.json({ success: true, data: restaurant });
};

export const deleteRestaurant = async (req, res) => {
  const restaurant = await findRestaurantOr404(req.params.id);

  await Promise.all([
    MenuItem.deleteMany({ restaurant: restaurant._id }),
    Review.deleteMany({ restaurant: restaurant._id }),
  ]);
  await restaurant.deleteOne();

  res.json({ success: true, data: restaurant });
};
