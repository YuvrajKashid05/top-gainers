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
  const entries = Object.entries(parsed);
  if (entries.length) {
    const values = [];
    const tuples = entries.map(([key, value], index) => {
      const offset = index * 3;
      values.push(key, String(value), updatedAt);
      return `($${offset + 1}, $${offset + 2}, $${offset + 3})`;
    });
    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO settings(setting_key, setting_value, updated_at)
         VALUES ${tuples.join(', ')}
         ON CONFLICT(setting_key) DO UPDATE
         SET setting_value = EXCLUDED.setting_value, updated_at = EXCLUDED.updated_at`,
        values,
      );
    });
  }
  return getSettings();
}
