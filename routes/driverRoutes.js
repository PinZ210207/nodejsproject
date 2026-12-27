import { Router } from 'express';
import {
  listDrivers,
  getDriver,
  createDriver,
  updateDriver,
  deleteDriver,
} from '../controllers/driverController.js';

import requireAdmin from '../middleware/requireAdmin.js';

const router = Router();

// Drivers are managed by admins only
router.use(requireAdmin);

router.route('/').get(listDrivers).post(createDriver);
router.route('/:id').get(getDriver).patch(updateDriver).delete(deleteDriver);

export default router;
