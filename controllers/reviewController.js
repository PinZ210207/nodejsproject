import mongoose from "mongoose";
import Review from "../models/Review.js";
import Restaurant from "../models/Restaurant.js";
import { httpError, pick } from "../utils/http.js";
import Order from "../models/Order.js";

const hasOrdered = (userId, restaurantId) =>
  Order.exists({
    user: userId,
    restaurant: restaurantId,
    status: { $ne: "cancelled" },
  });

export const canReview = async (req, res) => {
  const found = await hasOrdered(req.user.id, req.params.restaurantId);
  res.json({ success: true, data: Boolean(found) });
};

const refreshRestaurantRating = async (restaurantId) => {
  const [result] = await Review.aggregate([
    { $match: { restaurant: new mongoose.Types.ObjectId(restaurantId) } },
    { $group: { _id: null, average: { $avg: "$rating" } } },
  ]);

  const rating = result ? Math.round(result.average * 10) / 10 : 0;
  await Restaurant.findByIdAndUpdate(restaurantId, { rating });
};

export const listRestaurantReviews = async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.restaurantId);
  if (!restaurant) throw httpError(404, "Restaurant not found");

  const reviews = await Review.find({ restaurant: restaurant._id }).sort({
    createdAt: -1,
  });
  res.json({ success: true, count: reviews.length, data: reviews });
};

export const createReview = async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.restaurantId);
  if (!restaurant) throw httpError(404, "Restaurant not found");

  if (!(await hasOrdered(req.user.id, restaurant._id))) {
    throw httpError(403, "You can only review a restaurant you have ordered from");
  }

  const review = await Review.create({
    ...pick(req.body, ["customerName", "rating", "comment"]),
    restaurant: restaurant._id,
  });
  await refreshRestaurantRating(restaurant._id);

  res.status(201).json({ success: true, data: review });
};

export const getReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw httpError(404, "Review not found");
  res.json({ success: true, data: review });
};

export const updateReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw httpError(404, "Review not found");

  review.set(pick(req.body, ["customerName", "rating", "comment"]));
  await review.save();
  await refreshRestaurantRating(review.restaurant);

  res.json({ success: true, data: review });
};

export const deleteReview = async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw httpError(404, "Review not found");

  await refreshRestaurantRating(review.restaurant);
  res.json({ success: true, data: review });
};
