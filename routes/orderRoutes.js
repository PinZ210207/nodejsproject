import { Router } from 'express';
import {
  placeOrder,
  listOrders,
  getOrder,
  updateOrderStatus,
  cancelOrder,
  hideOrder,
  assignDriver,
  deleteOrder,
} from '../controllers/orderController.js';

import requireAdmin from '../middleware/requireAdmin.js';

const router = Router();

// Customers may list their own orders (?mine=true); listing everyone's orders is admin-only
const adminUnlessMine = (req, res, next) =>
  req.query.mine === 'true' ? next() : requireAdmin(req, res, next);

router.route('/').get(adminUnlessMine, listOrders).post(placeOrder);
router.route('/:id').get(getOrder).delete(requireAdmin, deleteOrder);
router.patch('/:id/status', requireAdmin, updateOrderStatus);
router.patch('/:id/cancel', cancelOrder);
router.patch('/:id/hide', hideOrder);
router.patch('/:id/driver', requireAdmin, assignDriver);

export default router;
