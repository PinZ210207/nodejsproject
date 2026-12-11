import { Router } from 'express';
import {
  listRestaurants,
  getRestaurant,
  createRestaurant,
  replaceRestaurant,
  deleteRestaurant,
} from '../controllers/restaurantController.js';

const router = Router();

router.route('/').get(listRestaurants).post(createRestaurant);
router.route('/:id').get(getRestaurant).put(replaceRestaurant).delete(deleteRestaurant);

export default router;
