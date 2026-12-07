import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createRateLimiters } from './middleware/rateLimit.js';
import { securityHeaders } from './middleware/security.js';
import { createAdminRouter } from './routes/admin.js';
import { createPublicRouter } from './routes/public.js';
import { PollState } from './state/pollState.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultDistDir = path.join(__dirname, '..', 'dist');

/**
 * Builds the Express application with injected dependencies for production or testing.
 */
export function createApp({ db, pollState = new PollState(), distDir = defaultDistDir } = {}) {
  const app = express();
  const limiters = createRateLimiters();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '16kb' }));

  app.use('/api', createPublicRouter({ db, pollState, limiters }));
  app.use('/api/admin', createAdminRouter({ db, pollState, limiters }));

  if (distDir && fs.existsSync(distDir)) {
    app.use(express.static(distDir, { index: false }));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return { app, pollState };
}
