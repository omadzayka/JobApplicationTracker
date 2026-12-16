// Builds the Express application. Kept separate from index.js (which starts
// the server) so the tests can import the app without opening a port.
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import config from './config.js';
import { query } from './db/pool.js';
import { requireAuth } from './middleware/auth.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import applicationRoutes from './routes/applications.js';
import statsRoutes from './routes/stats.js';

export function createApp() {
  const app = express();

  // Security headers. The CSP allows company logos from the two logo services.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'https://img.logo.dev', 'https://www.google.com', 'https://*.gstatic.com'],
        },
      },
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // ---------- API ----------
  app.get('/api/health', async (_req, res) => {
    await query('SELECT 1');
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', requireAuth, userRoutes);
  app.use('/api/applications', requireAuth, applicationRoutes);
  app.use('/api/stats', requireAuth, statsRoutes);
  app.use('/api', notFound);

  // ---------- Frontend (after `npm run build`) ----------
  // The built React app lives in client/dist. Serving it from the same server
  // means one deployment and no CORS or cross-site cookie issues.
  // (During development you use Vite on :5173 instead, which has hot reload.)
  const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
  if (!config.isTest && existsSync(clientDist)) {
    app.use(express.static(clientDist));
    // Any other path (e.g. /board) returns index.html and React Router takes over.
    app.get('/{*splat}', (_req, res) => res.sendFile(`${clientDist}/index.html`));
  }

  app.use(errorHandler);
  return app;
}
