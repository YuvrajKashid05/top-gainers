import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isNseEquity, normalizeQuote } from '../src/services/angel.service.js';

test('selects only NSE symbols in the EQ series', () => {
  assert.equal(isNseEquity({ exch_seg: 'NSE', symbol: 'EXAMPLE-EQ', token: '1' }), true);
  assert.equal(isNseEquity({ exch_seg: 'NSE', symbol: 'NIFTYBEES', token: '2' }), false);
  assert.equal(isNseEquity({ exch_seg: 'NSE', symbol: 'EXAMPLE-BE', token: '3' }), false);
  assert.equal(isNseEquity({ exch_seg: 'NFO', symbol: 'EXAMPLE-EQ', token: '4' }), false);
  assert.equal(isNseEquity({ exch_seg: 'NSE', symbol: 'EXAMPLE-EQ', token: '' }), false);
});

test('requires a positive gainer LTP strictly above the configured minimum', () => {
  const instrumentMap = new Map([
    [
      '1',
      {
        symbol: 'Example Equity',
        tradingSymbol: 'EXAMPLE-EQ',
        companyName: 'Example Security',
        token: '1',
        instrumentType: 'EQ',
      },
    ],
  ]);
  const quote = { symbolToken: '1', close: 20, percentChange: 1 };

  assert.equal(normalizeQuote({ ...quote, ltp: 20 }, instrumentMap, 20), null);
  assert.equal(normalizeQuote({ ...quote, ltp: 20.01 }, instrumentMap, 20).ltp, 20.01);
});
