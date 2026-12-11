import { Router } from 'express';
import {
  placeOrder,
  listOrders,
  getOrder,
  updateOrderStatus,
  assignDriver,
  deleteOrder,
} from '../controllers/orderController.js';

const router = Router();

router.route('/').get(listOrders).post(placeOrder);
router.route('/:id').get(getOrder).delete(deleteOrder);
router.patch('/:id/status', updateOrderStatus);
router.patch('/:id/driver', assignDriver);

export default router;
