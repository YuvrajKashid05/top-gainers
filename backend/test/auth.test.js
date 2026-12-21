import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.APP_AUTH_USERNAME = 'test-user';
process.env.APP_AUTH_PASSWORD = 'test-password';
process.env.APP_AUTH_SECRET = 'test-secret-with-more-than-thirty-two-characters';

const { authenticateCredentials, createAuthToken, requireAuth, verifyAuthToken } =
  await import('../src/middleware/auth.js');

test('authenticates configured credentials without accepting mismatches', () => {
  assert.equal(authenticateCredentials('test-user', 'test-password'), true);
  assert.equal(authenticateCredentials('test-user', 'wrong-password'), false);
  assert.equal(authenticateCredentials('wrong-user', 'test-password'), false);
});

test('accepts a valid token and rejects altered or expired tokens', () => {
  const now = Date.now();
  const token = createAuthToken('test-user', now);

  assert.equal(verifyAuthToken(token, now), true);
  assert.equal(verifyAuthToken(`${token}x`, now), false);
  assert.equal(verifyAuthToken(token, now + 13 * 60 * 60 * 1000), false);
});

test('requires a valid bearer token on protected API routes', () => {
  let nextCalled = false;
  const response = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  requireAuth({ get: () => '' }, response, () => {
    nextCalled = true;
  });
  assert.equal(response.statusCode, 401);
  assert.equal(nextCalled, false);

  requireAuth({ get: () => `Bearer ${createAuthToken('test-user')}` }, response, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});
