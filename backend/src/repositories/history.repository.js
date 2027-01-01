import { db } from '../database/db.js';

export async function insertSnapshot(
  rows,
  { topN, minPrice, capturedAt, category = 'gainers' },
  client = db,
) {
  for (const [index, row] of rows.entries()) {
    await client.query(
      `INSERT INTO top20_history (
        rank, category, symbol, trading_symbol, token, ltp, previous_close, change_value,
        change_percent, volume, traded_value, top_n_at_capture, min_price_at_capture, captured_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        row.rank ?? index + 1,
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
      ],
    );
  }
}

export async function cleanupHistory(historyDays, client = db) {
  const cutoff = new Date(Date.now() - Number(historyDays) * 24 * 60 * 60 * 1000).toISOString();
  await client.query(`DELETE FROM top20_history WHERE captured_at < $1`, [cutoff]);
}

function buildHistoryWhere({ date, symbol, rank, topN, category }) {
  const where = [];
  const values = [];
  if (date) {
    values.push(date);
    where.push(`LEFT(captured_at, 10) = $${values.length}`);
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
    [...values, 100000],
  );
  return rows;
}

export async function getHistoryCount() {
  const { rows } = await db.query('SELECT COUNT(*) AS count FROM top20_history');
  return Number(rows[0].count);
}
