import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

if (!env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required to connect to Neon PostgreSQL.');
}

export const db = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

export async function withTransaction(callback) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
