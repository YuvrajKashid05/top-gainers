import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

const TOKEN_LIFETIME_SECONDS = 12 * 60 * 60;

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function sign(payload) {
  return createHmac('sha256', env.APP_AUTH_SECRET).update(payload).digest('base64url');
}

export function createAuthToken(username, now = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Math.floor(now / 1000) + TOKEN_LIFETIME_SECONDS,
    }),
  ).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyAuthToken(token, now = Date.now()) {
  if (typeof token !== 'string') return false;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined || !safeEqual(signature, sign(payload))) {
    return false;
  }

  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return claims.sub === env.APP_AUTH_USERNAME && Number(claims.exp) > Math.floor(now / 1000);
  } catch {
    return false;
  }
}

export function authenticateCredentials(username, password) {
  return safeEqual(username, env.APP_AUTH_USERNAME) && safeEqual(password, env.APP_AUTH_PASSWORD);
}

export function requireAuth(req, res, next) {
  if (!env.APP_AUTH_ENABLED) return next();
  const authorization = req.get('authorization') || '';
  const match = /^Bearer ([^\s]+)$/.exec(authorization);
  if (!match || !verifyAuthToken(match[1])) {
    return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
  }
  return next();
}
