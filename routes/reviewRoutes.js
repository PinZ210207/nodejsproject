import { Router } from 'express';
import {
  listRestaurantReviews,
  createReview,
  canReview,
  getReview,
  updateReview,
  deleteReview,
} from '../controllers/reviewController.js';

// Mounted at /api, because the paths start with /restaurants/... and /reviews/...
const router = Router();

router.get('/restaurants/:restaurantId/can-review', canReview);
router.route('/restaurants/:restaurantId/reviews').get(listRestaurantReviews).post(createReview);
router.route('/reviews/:id').get(getReview).patch(updateReview).delete(deleteReview);

export default router;
