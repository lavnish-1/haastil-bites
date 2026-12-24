import { Router } from 'express';
import { login, me, signup } from '../controllers/authController.js';
import { requireLogin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, signupSchema } from '../validators/authSchemas.js';

const router = Router();

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.get('/me', requireLogin, me);

export default router;
