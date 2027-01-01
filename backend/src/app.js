import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import api from './routes/api.js';
import { errorHandler } from './middleware/error-handler.js';

function buildAllowedOrigins() {
  const configured = env.FRONTEND_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const allowed = new Set(configured);

  if (env.NODE_ENV !== 'production') {
    for (const origin of configured) {
      try {
        const parsed = new URL(origin);
        if (parsed.hostname === 'localhost') {
          parsed.hostname = '127.0.0.1';
          allowed.add(parsed.origin);
        } else if (parsed.hostname === '127.0.0.1') {
          parsed.hostname = 'localhost';
          allowed.add(parsed.origin);
        }
      } catch {
        // Leave invalid origin strings out of loopback expansion.
      }
    }
  }

  return allowed;
}

export function createApp() {
  const app = express();
  const allowedOrigins = buildAllowedOrigins();
  app.disable('x-powered-by');
  app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false);
  app.use(helmet());
  app.use(compression());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) return callback(null, true);
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT'],
      credentials: false,
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(morgan('tiny', { skip: (req) => req.path === '/api/health' }));
  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      limit: 120,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      skip: (req) => req.path === '/health',
    }),
  );
  app.use('/api', api);
  app.use(errorHandler);
  return app;
}

export const app = createApp();
