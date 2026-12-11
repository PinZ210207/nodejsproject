import { Router } from 'express';
import {
  listDrivers,
  getDriver,
  createDriver,
  updateDriver,
  deleteDriver,
} from '../controllers/driverController.js';

const router = Router();

router.route('/').get(listDrivers).post(createDriver);
router.route('/:id').get(getDriver).patch(updateDriver).delete(deleteDriver);

export default router;
