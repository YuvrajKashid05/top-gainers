import 'dotenv/config';

const number = (key, fallback) => {
  const value = Number(process.env[key]);
  return Number.isFinite(value) ? value : fallback;
};

export const env = {
  PORT: number('PORT', 5000),
  HOST: process.env.HOST || '127.0.0.1',
  FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || '',
  APP_AUTH_USERNAME: process.env.APP_AUTH_USERNAME || '',
  APP_AUTH_PASSWORD: process.env.APP_AUTH_PASSWORD || '',
  APP_AUTH_SECRET: process.env.APP_AUTH_SECRET || '',
  ANGEL_API_KEY: process.env.ANGEL_API_KEY || '',
  ANGEL_CLIENT_CODE: process.env.ANGEL_CLIENT_CODE || '',
  ANGEL_PIN: process.env.ANGEL_PIN || '',
  ANGEL_TOTP_SECRET: process.env.ANGEL_TOTP_SECRET || '',
  ANGEL_CLIENT_LOCAL_IP: process.env.ANGEL_CLIENT_LOCAL_IP || '',
  ANGEL_CLIENT_PUBLIC_IP: process.env.ANGEL_CLIENT_PUBLIC_IP || '',
  ANGEL_MAC_ADDRESS: process.env.ANGEL_MAC_ADDRESS || '',
  MARKET_TIMEZONE: process.env.MARKET_TIMEZONE || 'Asia/Kolkata',
  MARKET_OPEN: process.env.MARKET_OPEN || '09:15',
  MARKET_CLOSE: process.env.MARKET_CLOSE || '15:15',
  INSTRUMENT_REFRESH_HOURS: number('INSTRUMENT_REFRESH_HOURS', 24),
  QUOTE_BATCH_SIZE: Math.min(50, Math.max(1, number('QUOTE_BATCH_SIZE', 50))),
  REQUEST_TIMEOUT_MS: number('REQUEST_TIMEOUT_MS', 15000),
  MAX_RETRIES: Math.min(5, Math.max(0, number('MAX_RETRIES', 3))),
};

const authConfigCount = [env.APP_AUTH_USERNAME, env.APP_AUTH_PASSWORD, env.APP_AUTH_SECRET].filter(
  Boolean,
).length;

if (authConfigCount !== 0 && authConfigCount !== 3) {
  throw new Error(
    'APP_AUTH_USERNAME, APP_AUTH_PASSWORD, and APP_AUTH_SECRET must be set together.',
  );
}
if (env.APP_AUTH_SECRET && env.APP_AUTH_SECRET.length < 32) {
  throw new Error('APP_AUTH_SECRET must be at least 32 characters long.');
}
if (env.APP_AUTH_PASSWORD && env.APP_AUTH_PASSWORD.length < 12) {
  throw new Error('APP_AUTH_PASSWORD must be at least 12 characters long.');
}
if (env.NODE_ENV === 'production' && authConfigCount !== 3) {
  throw new Error('App authentication must be configured in production.');
}

env.APP_AUTH_ENABLED = authConfigCount === 3;
