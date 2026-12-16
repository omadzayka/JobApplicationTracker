// A single shared connection pool to PostgreSQL.
// A "pool" keeps a few open connections and reuses them, which is much
// faster than opening a new connection for every request.
import pg from 'pg';
import config from '../config.js';

// By default `pg` turns DATE columns into JavaScript Date objects at local
// midnight, which can shift the day by one depending on the time zone.
// We keep them as plain 'YYYY-MM-DD' strings instead.
const DATE_OID = 1082;
pg.types.setTypeParser(DATE_OID, (value) => value);

const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : undefined,
});

/** Run a parameterised SQL query. Always pass user input as `params`, never
 *  by gluing strings together — that is what prevents SQL injection. */
export function query(text, params) {
  return pool.query(text, params);
}

/** Run several queries as one all-or-nothing unit (a transaction).
 *  If anything inside `fn` throws, every change is rolled back. */
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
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

export default pool;
