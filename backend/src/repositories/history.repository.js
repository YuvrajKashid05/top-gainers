import { db } from '../database/db.js';

const HISTORY_INSERT_COLUMNS = `
  rank, category, symbol, trading_symbol, token, ltp, previous_close, change_value,
  change_percent, volume, traded_value, top_n_at_capture, min_price_at_capture, captured_at
`;
const HISTORY_COLUMN_COUNT = 14;
const INSERT_BATCH_SIZE = 100;
const EXPORT_CURSOR_BATCH_SIZE = 500;
const EXPORT_MAX_ROWS = 100_000;

function nextUtcDateIso(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString();
}

export async function insertSnapshot(
  rows,
  { topN, minPrice, capturedAt, category = 'gainers' },
  client = db,
) {
  for (let start = 0; start < rows.length; start += INSERT_BATCH_SIZE) {
    const batch = rows.slice(start, start + INSERT_BATCH_SIZE);
    const values = [];
    const tuples = batch.map((row, batchIndex) => {
      const offset = batchIndex * HISTORY_COLUMN_COUNT;
      values.push(
        row.rank ?? start + batchIndex + 1,
        row.category || category,
        row.symbol,
        row.tradingSymbol,
        row.token,
        row.ltp,
        row.previousClose,
        row.changeValue,
        row.changePercent,
        row.volume,
        row.tradedValue,
        topN,
        minPrice,
        capturedAt,
      );
      const placeholders = Array.from(
        { length: HISTORY_COLUMN_COUNT },
        (_, colIndex) => `$${offset + colIndex + 1}`,
      ).join(', ');
      return `(${placeholders})`;
    });
    await client.query(
      `INSERT INTO top20_history (${HISTORY_INSERT_COLUMNS}) VALUES ${tuples.join(', ')}`,
      values,
    );
  }
}

export async function cleanupHistory(historyDays, client = db) {
  const cutoff = new Date(Date.now() - Number(historyDays) * 24 * 60 * 60 * 1000).toISOString();
  await client.query(`DELETE FROM top20_history WHERE captured_at < $1`, [cutoff]);
}

export function buildHistoryWhere({ date, symbol, rank, topN, category }) {
  const where = [];
  const values = [];
  if (date) {
    values.push(`${date}T00:00:00.000Z`);
    const startParam = `$${values.length}`;
    values.push(nextUtcDateIso(date));
    const endParam = `$${values.length}`;
    where.push(`captured_at >= ${startParam} AND captured_at < ${endParam}`);
  }
  if (symbol) {
    values.push(`%${symbol}%`);
    where.push(`(symbol ILIKE $${values.length} OR trading_symbol ILIKE $${values.length})`);
  }
  if (rank) {
    values.push(rank);
    where.push(`rank = $${values.length}`);
  }
  if (topN) {
    values.push(topN);
    where.push(`top_n_at_capture = $${values.length}`);
  }
  if (category) {
    values.push(category);
    where.push(`category = $${values.length}`);
  }
  return {
    clause: where.length ? `WHERE ${where.join(' AND ')}` : '',
    values,
  };
}

const HISTORY_SELECT_COLUMNS = `id::double precision AS id, rank, category, symbol, trading_symbol AS "tradingSymbol",
  token, ltp, previous_close AS "previousClose", change_value AS "changeValue",
  change_percent AS "changePercent", volume, traded_value AS "tradedValue",
  top_n_at_capture AS "topNAtCapture",
  min_price_at_capture AS "minPriceAtCapture", captured_at AS "capturedAt"`;

export async function getHistory({ date, symbol, rank, topN, category, page = 1, pageSize = 50 }) {
  const { clause, values } = buildHistoryWhere({ date, symbol, rank, topN, category });
  const countResult = await db.query(
    `SELECT COUNT(*) AS count FROM top20_history ${clause}`,
    values,
  );
  const total = Number(countResult.rows[0].count);
  const offset = (page - 1) * pageSize;
  const pageValues = [...values, pageSize, offset];
  const result = await db.query(
    `SELECT ${HISTORY_SELECT_COLUMNS}
     FROM top20_history ${clause}
     ORDER BY captured_at DESC, category ASC, rank ASC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    pageValues,
  );
  return {
    rows: result.rows,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getSymbolHistory(symbol, limit = 200) {
  const { rows } = await db.query(
    `SELECT * FROM (
      SELECT id::double precision AS id, rank, category, symbol, trading_symbol AS "tradingSymbol",
        token, ltp, previous_close AS "previousClose", change_value AS "changeValue",
        change_percent AS "changePercent", volume, traded_value AS "tradedValue",
        top_n_at_capture AS "topNAtCapture", captured_at AS "capturedAt"
      FROM top20_history
      WHERE symbol = $1 OR trading_symbol = $1
      ORDER BY captured_at DESC LIMIT $2
    ) recent
    ORDER BY "capturedAt" ASC`,
    [symbol, limit],
  );
  return rows;
}

export async function getHistoryExport(filters = {}) {
  const { clause, values } = buildHistoryWhere(filters);
  const { rows } = await db.query(
    `SELECT ${HISTORY_SELECT_COLUMNS}
     FROM top20_history ${clause}
     ORDER BY captured_at DESC, category ASC, rank ASC
     LIMIT $${values.length + 1}`,
    [...values, EXPORT_MAX_ROWS],
  );
  return rows;
}

export async function streamHistoryExport(
  filters = {},
  {
    onBatch,
    batchSize = EXPORT_CURSOR_BATCH_SIZE,
    maxRows = EXPORT_MAX_ROWS,
    shouldStop = () => false,
    pool = db,
  } = {},
) {
  const { clause, values } = buildHistoryWhere(filters);
  const client = await pool.connect();
  let inTransaction = false;
  let cursorOpen = false;
  let fetched = 0;

  try {
    await client.query('BEGIN');
    inTransaction = true;
    await client.query(
      `DECLARE export_cursor NO SCROLL CURSOR FOR
       SELECT ${HISTORY_SELECT_COLUMNS}
       FROM top20_history ${clause}
       ORDER BY captured_at DESC, category ASC, rank ASC
       LIMIT $${values.length + 1}`,
      [...values, maxRows],
    );
    cursorOpen = true;

    while (!shouldStop()) {
      const remaining = maxRows - fetched;
      if (remaining <= 0) break;
      const limit = Math.min(batchSize, remaining);
      const { rows } = await client.query(`FETCH ${limit} FROM export_cursor`);
      if (!rows.length) break;
      fetched += rows.length;
      const keepGoing = await onBatch(rows, fetched);
      if (keepGoing === false || rows.length < limit) break;
    }

    if (cursorOpen) {
      await client.query('CLOSE export_cursor');
      cursorOpen = false;
    }
    await client.query('COMMIT');
    inTransaction = false;
    return fetched;
  } catch (error) {
    if (cursorOpen) {
      await client.query('CLOSE export_cursor').catch(() => {});
    }
    if (inTransaction) {
      await client.query('ROLLBACK').catch(() => {});
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function getHistoryCount() {
  const { rows } = await db.query('SELECT COUNT(*) AS count FROM top20_history');
  return Number(rows[0].count);
}
