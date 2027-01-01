import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test';

const { db } = await import('../src/database/db.js');
const { replaceLatestStocks } = await import('../src/repositories/stock.repository.js');
const { buildHistoryWhere, insertSnapshot, streamHistoryExport } =
  await import('../src/repositories/history.repository.js');
const { getMarketPayload, invalidateMarketCache } =
  await import('../src/services/market.service.js');

function makeStock(i, category = 'gainers') {
  return {
    rank: i + 1,
    category,
    exchange: 'NSE',
    symbol: `SYM${i}`,
    tradingSymbol: `SYM${i}-EQ`,
    companyName: `Company ${i}`,
    token: String(1000 + i),
    ltp: 100 + i,
    previousClose: 95 + i,
    changeValue: 5,
    changePercent: 5,
    openPrice: 96,
    highPrice: 102,
    lowPrice: 95,
    volume: 1000,
    tradedValue: 100000,
    totalBuyQty: 500,
    totalSellQty: 400,
    weekHigh52: 120,
    weekLow52: 80,
    exchangeFeedTime: '2027-01-01 10:00:00',
    updatedAt: '2027-01-01T04:30:00.000Z',
  };
}

test('batches replaceLatestStocks into multi-row INSERT statements', async () => {
  const calls = [];
  const client = {
    query: async (sql, params = []) => {
      calls.push({ sql, params });
      return { rows: [] };
    },
  };

  // 40 rows (topN=20 gainers + losers): 1 DELETE + 1 batched INSERT
  await replaceLatestStocks(
    Array.from({ length: 40 }, (_, i) => makeStock(i)),
    client,
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[0].sql, 'DELETE FROM stocks');
  assert.match(calls[1].sql, /^INSERT INTO stocks \([\s\S]+?\) VALUES \(/);
  assert.equal(calls[1].params.length, 40 * 22);

  // 200 rows (topN=100 gainers + losers): 1 DELETE + 4 batches of 50
  calls.length = 0;
  await replaceLatestStocks(
    Array.from({ length: 200 }, (_, i) => makeStock(i)),
    client,
  );
  assert.equal(calls.length, 5);
  assert.equal(calls[1].params.length, 50 * 22);
  assert.equal(calls[4].params.length, 50 * 22);
});

test('batches insertSnapshot into multi-row INSERT statements', async () => {
  const calls = [];
  const client = {
    query: async (sql, params = []) => {
      calls.push({ sql, params });
      return { rows: [] };
    },
  };

  // 20 rows -> 1 INSERT
  await insertSnapshot(
    Array.from({ length: 20 }, (_, i) => makeStock(i)),
    { topN: 20, minPrice: 20, capturedAt: '2027-01-01T04:30:00.000Z', category: 'gainers' },
    client,
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].params.length, 20 * 14);

  // 120 rows -> 2 INSERTs (100 + 20)
  calls.length = 0;
  await insertSnapshot(
    Array.from({ length: 120 }, (_, i) => makeStock(i)),
    { topN: 100, minPrice: 20, capturedAt: '2027-01-01T04:30:00.000Z', category: 'losers' },
    client,
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[0].params.length, 100 * 14);
  assert.equal(calls[1].params.length, 20 * 14);
});

test('buildHistoryWhere uses an indexable UTC range instead of LEFT(captured_at, 10)', () => {
  const result = buildHistoryWhere({ date: '2026-12-31', category: 'gainers' });
  assert.equal(result.clause.includes('LEFT('), false);
  assert.match(result.clause, /captured_at >= \$1 AND captured_at < \$2/);
  assert.deepEqual(result.values, [
    '2026-12-31T00:00:00.000Z',
    '2027-01-01T00:00:00.000Z',
    'gainers',
  ]);
});

test('streamHistoryExport streams batches via SQL cursor and releases client cleanly', async () => {
  const log = [];
  let remaining = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }];
  let released = false;
  const fakePool = {
    connect: async () => ({
      query: async (sql) => {
        log.push(sql.trim().split('\n')[0]);
        if (sql.startsWith('FETCH')) {
          const count = Number(sql.split(' ')[1]);
          const chunk = remaining.slice(0, count);
          remaining = remaining.slice(count);
          return { rows: chunk };
        }
        return { rows: [] };
      },
      release: () => {
        released = true;
      },
    }),
  };

  const batches = [];
  const total = await streamHistoryExport(
    { category: 'gainers' },
    {
      pool: fakePool,
      batchSize: 2,
      onBatch: async (rows) => {
        batches.push(rows.map((r) => r.id));
        return true;
      },
    },
  );
  assert.equal(total, 5);
  assert.deepEqual(batches, [[1, 2], [3, 4], [5]]);
  assert.equal(log[0], 'BEGIN');
  assert.match(log[1], /^DECLARE export_cursor NO SCROLL CURSOR FOR/);
  assert.equal(log.at(-2), 'CLOSE export_cursor');
  assert.equal(log.at(-1), 'COMMIT');
  assert.equal(released, true);

  // Error path rolls back, closes cursor, and releases client
  const errLog = [];
  let errReleased = false;
  const errorPool = {
    connect: async () => ({
      query: async (sql) => {
        errLog.push(sql.trim().split('\n')[0]);
        if (sql.startsWith('FETCH')) throw new Error('cursor boom');
        return { rows: [] };
      },
      release: () => {
        errReleased = true;
      },
    }),
  };
  await assert.rejects(
    () =>
      streamHistoryExport(
        {},
        {
          pool: errorPool,
          batchSize: 2,
          onBatch: async () => true,
        },
      ),
    /cursor boom/,
  );
  assert.equal(errLog.includes('CLOSE export_cursor'), true);
  assert.equal(errLog.includes('ROLLBACK'), true);
  assert.equal(errReleased, true);
});

test('getMarketPayload caches results, omits duplicate rows, and supports invalidation', async () => {
  const originalQuery = db.query.bind(db);
  let queryCount = 0;
  db.query = async (sql) => {
    queryCount += 1;
    if (sql.includes('FROM settings')) {
      return {
        rows: [
          { setting_key: 'topN', setting_value: '20' },
          { setting_key: 'minPrice', setting_value: '20' },
        ],
      };
    }
    if (sql.includes('FROM stocks')) {
      return {
        rows: [
          { ...makeStock(0, 'gainers'), trading_symbol: 'G1-EQ', company_name: 'G1' },
          { ...makeStock(0, 'losers'), trading_symbol: 'L1-EQ', company_name: 'L1' },
        ],
      };
    }
    if (sql.includes('FROM refresh_logs')) {
      return {
        rows: [
          {
            id: 1,
            status: 'SUCCESS',
            stocks_scanned: 100,
            stocks_qualifying: 2,
            stocks_saved: 2,
            error_message: null,
            started_at: '2027-01-01T04:30:00.000Z',
            completed_at: '2027-01-01T04:30:05.000Z',
          },
        ],
      };
    }
    return { rows: [] };
  };

  try {
    invalidateMarketCache();
    const first = await getMarketPayload('gainers');
    assert.equal(queryCount, 4);
    assert.equal('rows' in first, false);
    assert.equal(first.gainers.length, 1);
    assert.equal(first.losers.length, 1);

    const second = await getMarketPayload('losers');
    assert.equal(queryCount, 4); // Served from in-memory cache
    assert.equal(second.category, 'losers');
    assert.equal('rows' in second, false);

    invalidateMarketCache();
    await getMarketPayload('gainers');
    assert.equal(queryCount, 8);
  } finally {
    db.query = originalQuery;
    invalidateMarketCache();
  }
});
