import { Router } from 'express';
import {
  createItem,
  listAllItems,
  listMenu,
  restockItem,
  updateItem,
} from '../controllers/menuController.js';
import { requireAdmin, requireLogin } from '../middleware/auth.js';
import { checkId } from '../middleware/checkId.js';
import { validate } from '../middleware/validate.js';
import { createItemSchema, restockSchema, updateItemSchema } from '../validators/menuSchemas.js';

const router = Router();

router.param('id', checkId); // runs for every route below that has :id

router.get('/', listMenu); // open to everyone, so students can look before signing up

// Every route after this line is for the admin only.
router.use(requireLogin, requireAdmin);

router.get('/all', listAllItems);
router.post('/', validate(createItemSchema), createItem);
router.patch('/:id', validate(updateItemSchema), updateItem);
router.post('/:id/restock', validate(restockSchema), restockItem);

export default router;
