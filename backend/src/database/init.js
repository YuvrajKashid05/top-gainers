import { db } from './db.js';
import { withTransaction } from './db.js';
import { defaultSettings, schemaSql } from './schema.sql.js';

export async function initializeDatabase() {
  await db.query(schemaSql);

  // Enable trigram indexes for substring ILIKE searches if the database permits it.
  try {
    await db.query('CREATE EXTENSION IF NOT EXISTS pg_trgm');
    await db.query(
      'CREATE INDEX IF NOT EXISTS idx_history_symbol_trgm ON top20_history USING gin (symbol gin_trgm_ops)',
    );
    await db.query(
      'CREATE INDEX IF NOT EXISTS idx_history_trading_symbol_trgm ON top20_history USING gin (trading_symbol gin_trgm_ops)',
    );
  } catch (error) {
    console.warn(
      '[db] Skipping pg_trgm index setup:',
      error instanceof Error ? error.message : 'unavailable',
    );
  }

  const now = new Date().toISOString();
  await withTransaction(async (client) => {
    const entries = Object.entries(defaultSettings);
    const values = [];
    const tuples = entries.map(([key, value], index) => {
      const offset = index * 3;
      values.push(key, String(value), now);
      return `($${offset + 1}, $${offset + 2}, $${offset + 3})`;
    });
    await client.query(
      `INSERT INTO settings(setting_key, setting_value, updated_at)
       VALUES ${tuples.join(', ')}
       ON CONFLICT(setting_key) DO NOTHING`,
      values,
    );
  });
}
