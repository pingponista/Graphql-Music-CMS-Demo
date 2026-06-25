/**
 * db.js
 * ─────
 * Configures and exports a shared PostgreSQL connection Pool.
 *
 * Reads DATABASE_URL from process.env (loaded via --env-file flag in Node ≥22).
 * SSL is always enforced with rejectUnauthorized: false to support Neon's
 * self-signed proxy certificates without bundling a CA cert.
 */

import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    '[db] DATABASE_URL environment variable is not set. ' +
    'Make sure you ran: node --env-file=.env index.js'
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false, // Required for Neon's TLS proxy
  },
  // Connection pool sizing – sensible defaults for a small CMS
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (err) => {
  console.error('[db] Unexpected error on idle client:', err);
  process.exit(1);
});

/**
 * Execute a parameterised SQL query.
 * @param {string}  text   - SQL statement with $1, $2 … placeholders.
 * @param {Array}   params - Bound parameter values.
 * @returns {Promise<import('pg').QueryResult>}
 */
export async function query(text, params) {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  console.log('[db] query executed', { text, duration, rows: result.rowCount });
  return result;
}

export default pool;
