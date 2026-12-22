import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/errors.js';
import applicationRoutes from './routes/applications.js';
import authRoutes from './routes/auth.js';

// Kept apart from index.js so that tests can use the app without a port.
// There is no CORS setup: Vite proxies /api, so the browser sees one origin.
export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/applications', applicationRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
