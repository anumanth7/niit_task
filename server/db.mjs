import 'dotenv/config';
import pg from 'pg';

const { Pool, types } = pg;

// Keep PostgreSQL DATE (OID 1082) as YYYY-MM-DD strings without local timezone shift
types.setTypeParser(1082, (val) => val);

export const hasDatabaseUrl = Boolean(
  process.env.DATABASE_URL &&
  !process.env.DATABASE_URL.includes('[YOUR-DATABASE-PASSWORD]')
);

export const pool = hasDatabaseUrl
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: { rejectUnauthorized: false },
    })
  : null;

if (pool) {
  pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err.message);
  });
} else {
  console.log('[FactoryFlow Backend] Running in Local In-Memory Simulation Mode (No DATABASE_URL configured).');
}

export async function withTx(fn) {
  if (!pool) {
    throw new Error('PostgreSQL database not configured');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL statement_timeout = '20s'");
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
