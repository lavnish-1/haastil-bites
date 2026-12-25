import { Router } from 'express';
import {
  listMyOrders,
  listOrders,
  placeOrder,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { requireAdmin, requireLogin } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, updateStatusSchema } from '../validators/orderSchemas.js';

const router = Router();

router.param('id', checkId); // runs for every route below that has :id

// Every route needs a login.
router.use(requireLogin);

router.post('/', validate(createOrderSchema), placeOrder);
router.get('/mine', listMyOrders);

// Every route after this line is for the admin only.
router.use(requireAdmin);

router.get('/', listOrders);
router.patch('/:id/status', validate(updateStatusSchema), updateOrderStatus);

export default router;
