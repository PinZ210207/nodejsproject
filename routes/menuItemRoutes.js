import { Router } from 'express';
import {
  listMenuItems,
  getMenuItem,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '../controllers/menuItemController.js';

import requireAdmin from '../middleware/requireAdmin.js';

const router = Router();

// Anyone can read the menu; only admins change it
router.route('/').get(listMenuItems).post(requireAdmin, createMenuItem);
router
  .route('/:id')
  .get(getMenuItem)
  .patch(requireAdmin, updateMenuItem)
  .delete(requireAdmin, deleteMenuItem);

export default router;
