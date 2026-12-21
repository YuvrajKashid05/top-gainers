import { db } from '../database/db.js';

function mapRefresh(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    status: row.status,
    stocksScanned: row.stocks_scanned,
    stocksQualifying: row.stocks_qualifying,
    stocksSaved: row.stocks_saved,
    errorMessage: row.error_message,
    startedAt: row.started_at,
    completedAt: row.completed_at,
  };
}

export async function saveRefreshLog(data, client = db) {
  await client.query(
    `INSERT INTO refresh_logs(
      status, stocks_scanned, stocks_qualifying, stocks_saved, error_message, started_at, completed_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      data.status,
      data.stocksScanned,
      data.stocksQualifying,
      data.stocksSaved,
      data.errorMessage,
      data.startedAt,
      data.completedAt,
    ],
  );
}

export async function getLatestRefresh() {
  const { rows } = await db.query('SELECT * FROM refresh_logs ORDER BY id DESC LIMIT 1');
  return mapRefresh(rows[0]);
}

export async function getLastSuccessfulRefresh() {
  const { rows } = await db.query(
    `SELECT * FROM refresh_logs WHERE status = 'SUCCESS' ORDER BY id DESC LIMIT 1`,
  );
  return mapRefresh(rows[0]);
}
