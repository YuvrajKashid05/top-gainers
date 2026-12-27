import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isNseEquity, normalizeQuote } from '../src/services/angel.service.js';
import {
  formatIndianDateTime,
  isMarketHoliday,
  isSnapshotMinute,
  isTradingDay,
  isWithinMarketHours,
  marketNowParts,
} from '../src/utils/time.js';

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

test('skips weekends and official NSE holidays for market hours and snapshots', () => {
  const ist = (iso) => new Date(`${iso}+05:30`);

  // Regular weekday during market hours (Thursday, 2026-12-24 10:15 IST)
  const tradingDay = ist('2026-12-24T10:15:00');
  assert.equal(isTradingDay(marketNowParts('Asia/Kolkata', tradingDay)), true);
  assert.equal(isWithinMarketHours('09:15', '15:15', 'Asia/Kolkata', tradingDay), true);
  assert.equal(isSnapshotMinute('Asia/Kolkata', tradingDay), true);

  // Regular weekday outside market hours
  assert.equal(
    isWithinMarketHours('09:15', '15:15', 'Asia/Kolkata', ist('2026-12-24T16:00:00')),
    false,
  );

  // Saturday & Sunday
  assert.equal(
    isWithinMarketHours('09:15', '15:15', 'Asia/Kolkata', ist('2026-12-26T10:15:00')),
    false,
  );
  assert.equal(
    isWithinMarketHours('09:15', '15:15', 'Asia/Kolkata', ist('2026-12-27T10:15:00')),
    false,
  );

  // Official NSE 2026 weekday holiday (Christmas, Friday 2026-12-25)
  const christmas2026 = ist('2026-12-25T10:15:00');
  assert.equal(isMarketHoliday(marketNowParts('Asia/Kolkata', christmas2026)), true);
  assert.equal(isWithinMarketHours('09:15', '15:15', 'Asia/Kolkata', christmas2026), false);
  assert.equal(isSnapshotMinute('Asia/Kolkata', christmas2026), false);

  // Official NSE 2027 weekday holidays (Republic Day & Diwali Laxmi Pujan)
  assert.equal(
    isWithinMarketHours('09:15', '15:15', 'Asia/Kolkata', ist('2027-01-26T10:15:00')),
    false,
  );
  assert.equal(
    isWithinMarketHours('09:15', '15:15', 'Asia/Kolkata', ist('2027-10-29T10:15:00')),
    false,
  );

  // Optional MARKET_HOLIDAYS env override for ad-hoc closures
  const previous = process.env.MARKET_HOLIDAYS;
  process.env.MARKET_HOLIDAYS = '2026-12-24, invalid-date';
  try {
    assert.equal(isMarketHoliday(marketNowParts('Asia/Kolkata', tradingDay)), true);
    assert.equal(isWithinMarketHours('09:15', '15:15', 'Asia/Kolkata', tradingDay), false);
    assert.equal(isSnapshotMinute('Asia/Kolkata', tradingDay), false);
  } finally {
    if (previous === undefined) delete process.env.MARKET_HOLIDAYS;
    else process.env.MARKET_HOLIDAYS = previous;
  }
});

test('formats timestamps in Indian date and time format (IST)', () => {
  assert.equal(formatIndianDateTime('2026-12-24T04:45:00.000Z'), '24 Dec 2026, 10:15:00 am');
  assert.equal(formatIndianDateTime('2026-12-23T18:30:00.000Z'), '24 Dec 2026, 12:00:00 am');
  assert.equal(formatIndianDateTime('2026-12-24T09:45:00.000Z'), '24 Dec 2026, 3:15:00 pm');
  assert.equal(formatIndianDateTime(null), '');
  assert.equal(formatIndianDateTime(''), '');
  assert.equal(formatIndianDateTime('not-a-date'), 'not-a-date');
});
