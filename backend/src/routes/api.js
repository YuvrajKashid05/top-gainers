import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getSettingsController,
  putSettingsController,
} from '../controllers/settings.controller.js';
import {
  historyController,
  historyCsvController,
  historyJsonController,
  latestController,
  losersController,
  manualRefreshController,
  statusController,
  symbolHistoryController,
  topController,
} from '../controllers/market.controller.js';
import { validate } from '../middleware/validate.js';
import { env } from '../config/env.js';
import { authenticateCredentials, createAuthToken, requireAuth } from '../middleware/auth.js';
import {
  historyQuerySchema,
  marketQuerySchema,
  symbolParamsSchema,
} from '../validators/market.validators.js';
import { settingsSchema } from '../validators/settings.validators.js';
import { z } from 'zod';

const router = Router();
const refreshLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
const exportQuerySchema = historyQuerySchema.omit({ page: true, pageSize: true });
const loginSchema = z.object({
  username: z.string().min(1).max(200),
  password: z.string().min(1).max(200),
});

router.get('/health', (_req, res) =>
  res.json({
    success: true,
    service: 'nse-top-gainers',
    timestamp: new Date().toISOString(),
    authRequired: env.APP_AUTH_ENABLED,
  }),
);
router.post(
  '/auth/login',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  }),
  validate({ body: loginSchema }),
  (req, res) => {
    if (!authenticateCredentials(req.validated.body.username, req.validated.body.password)) {
      return res
        .status(401)
        .json({ success: false, message: 'Username or password is incorrect.' });
    }
    return res.json({
      success: true,
      token: createAuthToken(req.validated.body.username),
    });
  },
);
function privateRevalidate(_req, res, next) {
  res.setHeader('Cache-Control', 'private, no-cache');
  next();
}

router.use(requireAuth);
router.get(
  '/market/top',
  privateRevalidate,
  validate({ query: marketQuerySchema }),
  topController,
);
router.get('/market/losers', privateRevalidate, losersController);
router.get(
  '/market/latest',
  privateRevalidate,
  validate({ query: marketQuerySchema }),
  latestController,
);
router.get(
  '/market/history',
  privateRevalidate,
  validate({ query: historyQuerySchema }),
  historyController,
);
router.get(
  '/market/history/export.csv',
  validate({ query: exportQuerySchema }),
  historyCsvController,
);
router.get(
  '/market/history/export.json',
  validate({ query: exportQuerySchema }),
  historyJsonController,
);
router.get(
  '/market/history/:symbol',
  privateRevalidate,
  validate({ params: symbolParamsSchema }),
  symbolHistoryController,
);
router.post('/market/refresh', refreshLimiter, manualRefreshController);
router.get('/market/status', privateRevalidate, statusController);
router.get('/settings', privateRevalidate, getSettingsController);
router.put('/settings', writeLimiter, validate({ body: settingsSchema }), putSettingsController);

export default router;
