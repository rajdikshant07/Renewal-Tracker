import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import healthRoutes from './routes/healthRoutes.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import renewalRoutes from './routes/renewalRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp({ clientOrigin, authRateLimitMax } = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: clientOrigin || process.env.CLIENT_ORIGIN || false,
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', healthRoutes);
  app.use('/api/auth', createAuthRoutes({ authRateLimitMax }));
  app.use('/api/renewals', renewalRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
