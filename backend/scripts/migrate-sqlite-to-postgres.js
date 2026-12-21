import { existsSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { db } from '../src/database/db.js';
import { defaultSettings, schemaSql } from '../src/database/schema.sql.js';

const sourcePath = process.argv[2] ? path.resolve(process.argv[2]) : '';
const tableData = [
  {
    name: 'settings',
    columns: ['id', 'setting_key', 'setting_value', 'updated_at'],
  },
  {
    name: 'stocks',
    columns: [
      'id',
      'rank',
      'exchange',
      'symbol',
      'trading_symbol',
      'company_name',
      'token',
      'ltp',
      'previous_close',
      'change_value',
      'change_percent',
      'open_price',
      'high_price',
      'low_price',
      'volume',
      'traded_value',
      'total_buy_qty',
      'total_sell_qty',
      'week_high_52',
      'week_low_52',
      'exchange_feed_time',
      'updated_at',
    ],
  },
  {
    name: 'top20_history',
    columns: [
      'id',
      'rank',
      'symbol',
      'trading_symbol',
      'token',
      'ltp',
      'previous_close',
      'change_value',
      'change_percent',
      'volume',
      'traded_value',
      'top_n_at_capture',
      'min_price_at_capture',
      'captured_at',
    ],
  },
  {
    name: 'refresh_logs',
    columns: [
      'id',
      'status',
      'stocks_scanned',
      'stocks_qualifying',
      'stocks_saved',
      'error_message',
      'started_at',
      'completed_at',
    ],
  },
];

function containsOnlyDefaultSettings(rows) {
  const expected = Object.entries(defaultSettings);
  return (
    rows.length === expected.length &&
    expected.every(([key, value]) => {
      const allowedValues = key === 'segment' ? ['ALL', 'EQ'] : [String(value)];
      return rows.some(
        (row) => row.setting_key === key && allowedValues.includes(row.setting_value),
      );
    })
  );
}

if (!sourcePath || !existsSync(sourcePath)) {
  console.error('Usage: node scripts/migrate-sqlite-to-postgres.js <path-to-market.db>');
  process.exitCode = 1;
} else {
  const source = new DatabaseSync(sourcePath, { readOnly: true });
  let client;
  try {
    const integrity = source.prepare('PRAGMA quick_check').get();
    if (integrity.quick_check !== 'ok') {
      throw new Error(`SQLite integrity check failed: ${integrity.quick_check}`);
    }

    const sourceRows = new Map(
      tableData.map(({ name }) => [name, source.prepare(`SELECT * FROM ${name}`).all()]),
    );
    await db.query(schemaSql);
    client = await db.connect();
    await client.query('BEGIN');

    for (const { name } of tableData) {
      if (name === 'settings') {
        const { rows } = await client.query(
          'SELECT setting_key, setting_value FROM settings ORDER BY setting_key',
        );
        if (rows.length > 0 && !containsOnlyDefaultSettings(rows)) {
          throw new Error(
            'Target settings are not the untouched defaults; migration stopped to preserve them.',
          );
        }
        continue;
      }

      const { rows } = await client.query(`SELECT COUNT(*) AS count FROM ${name}`);
      if (Number(rows[0].count) !== 0) {
        throw new Error(
          `Target table "${name}" is not empty; migration stopped without importing data.`,
        );
      }
    }

    for (const { name, columns } of tableData) {
      const rows = sourceRows.get(name);
      if (name === 'settings') {
        for (const row of rows) {
          await client.query(
            `INSERT INTO settings(setting_key, setting_value, updated_at)
             VALUES ($1, $2, $3)
             ON CONFLICT(setting_key) DO UPDATE
             SET setting_value = EXCLUDED.setting_value, updated_at = EXCLUDED.updated_at`,
            [row.setting_key, row.setting_value, row.updated_at],
          );
        }
        continue;
      }

      const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
      for (const row of rows) {
        await client.query(
          `INSERT INTO ${name} (${columns.join(', ')}) VALUES (${placeholders})`,
          columns.map((column) => row[column]),
        );
      }
      await client.query(
        `SELECT setval(
          pg_get_serial_sequence($1, 'id'),
          COALESCE((SELECT MAX(id) FROM ${name}), 1),
          EXISTS (SELECT 1 FROM ${name})
        )`,
        [name],
      );
    }

    await client.query('COMMIT');
    for (const { name } of tableData) {
      console.log(`Migrated ${sourceRows.get(name).length} ${name} rows.`);
    }
    console.log('SQLite data migration completed successfully.');
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    console.error('SQLite data migration failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    client?.release();
    source.close();
    await db.end();
  }
}
