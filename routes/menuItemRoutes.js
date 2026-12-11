import { Router } from 'express';
import {
  listMenuItems,
  getMenuItem,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '../controllers/menuItemController.js';

const router = Router();

router.route('/').get(listMenuItems).post(createMenuItem);
router.route('/:id').get(getMenuItem).patch(updateMenuItem).delete(deleteMenuItem);

export default router;
