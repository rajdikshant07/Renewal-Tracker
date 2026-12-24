import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createAuthRateLimiter } from '../middleware/rateLimiters.js';
import { registerSchema, loginSchema } from '../validators/authValidators.js';

export function createAuthRoutes({ authRateLimitMax } = {}) {
  const router = Router();
  const authLimiter = createAuthRateLimiter(authRateLimitMax);

  router.post('/register', authLimiter, validateBody(registerSchema), register);
  router.post('/login', authLimiter, validateBody(loginSchema), login);
  router.get('/me', requireAuth, getMe);

  return router;
}
