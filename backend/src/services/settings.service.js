import { db, withTransaction } from '../database/db.js';
import { settingsSchema } from '../validators/settings.validators.js';

export async function getSettings() {
  const { rows } = await db.query('SELECT setting_key, setting_value FROM settings');
  const raw = Object.fromEntries(rows.map((row) => [row.setting_key, row.setting_value]));
  return {
    topN: Number(raw.topN ?? 20),
    minPrice: Number(raw.minPrice ?? 20),
    historyDays: Number(raw.historyDays ?? 5),
    refreshInterval: 5,
    market: raw.market ?? 'NSE',
    segment: 'EQ',
    theme: raw.theme ?? 'system',
  };
}

export async function updateSettings(input) {
  const parsed = settingsSchema.parse(input);
  const updatedAt = new Date().toISOString();
  await withTransaction(async (client) => {
    for (const [key, value] of Object.entries(parsed)) {
      await client.query(
        `INSERT INTO settings(setting_key, setting_value, updated_at)
         VALUES ($1, $2, $3)
         ON CONFLICT(setting_key) DO UPDATE
         SET setting_value = EXCLUDED.setting_value, updated_at = EXCLUDED.updated_at`,
        [key, String(value), updatedAt],
      );
    }
  });
  return getSettings();
}
