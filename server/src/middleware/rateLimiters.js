import { rateLimit } from 'express-rate-limit';

export function createAuthRateLimiter(max = 20) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      res.status(429).json({
        error: {
          message: 'Too many authentication attempts. Please try again later.',
          fields: {},
        },
      });
    },
  });
}
