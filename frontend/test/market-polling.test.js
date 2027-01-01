import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shouldPollMarketData } from '../src/features/dashboard/hooks/marketPolling.js';

test('polling is allowed whenever the tab is visible and no request is in flight', () => {
  assert.equal(shouldPollMarketData({ inFlight: false, hidden: false }), true);
});

test('market data polling skips hidden tabs and in-flight requests', () => {
  assert.equal(shouldPollMarketData({ inFlight: true, hidden: false }), false);
  assert.equal(shouldPollMarketData({ inFlight: false, hidden: true }), false);
});
