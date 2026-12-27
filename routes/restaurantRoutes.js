import { Router } from 'express';
import {
  listRestaurants,
  getRestaurant,
  createRestaurant,
  replaceRestaurant,
  deleteRestaurant,
} from '../controllers/restaurantController.js';

import requireAdmin from '../middleware/requireAdmin.js';

const router = Router();

router.route('/').get(listRestaurants).post(requireAdmin, createRestaurant);
router
  .route('/:id')
  .get(getRestaurant)
  .put(requireAdmin, replaceRestaurant)
  .delete(requireAdmin, deleteRestaurant);

export default router;
