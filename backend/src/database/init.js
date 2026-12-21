import { db } from './db.js';
import { withTransaction } from './db.js';
import { defaultSettings, schemaSql } from './schema.sql.js';

export async function initializeDatabase() {
  await db.query(schemaSql);

  const now = new Date().toISOString();
  await withTransaction(async (client) => {
    for (const [key, value] of Object.entries(defaultSettings)) {
      await client.query(
        `INSERT INTO settings(setting_key, setting_value, updated_at)
         VALUES ($1, $2, $3)
         ON CONFLICT(setting_key) DO NOTHING`,
        [key, String(value), now],
      );
    }
  });
}
