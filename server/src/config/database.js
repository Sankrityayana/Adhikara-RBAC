import pg from 'pg';
import config from './env.js';
import logger from '../utils/logger.js';

const { Pool } = pg;

/**
 * PostgreSQL connection pool.
 * Supports two modes:
 *  1. DATABASE_URL connection string (Supabase, Railway, Render, etc.)
 *  2. Individual DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD env vars (Docker, local)
 */
const poolConfig = config.db.connectionString
  ? {
      connectionString: config.db.connectionString,
      ssl: { rejectUnauthorized: false }, // Required for Supabase / cloud providers
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    }
  : {
      host: config.db.host,
      port: config.db.port,
      database: config.db.name,
      user: config.db.user,
      password: config.db.password,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    };

const pool = new Pool(poolConfig);

// ---------- Pool-level event handlers ----------

pool.on('connect', () => {
  logger.debug('New client connected to PostgreSQL pool');
});

pool.on('error', (err) => {
  logger.error('Unexpected error on idle PostgreSQL client', { error: err.message });
  // Don't crash the process — the pool will handle reconnection
});

// ---------- Helpers ----------

/**
 * Execute a parameterized SQL query against the pool.
 *
 * @param {string}   text   - SQL statement with $1, $2, … placeholders
 * @param {any[]}    params - Bind parameters (order matches placeholders)
 * @returns {Promise<pg.QueryResult>} The query result set
 */
const query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug('Executed query', { text: text.substring(0, 80), duration: `${duration}ms`, rows: result.rowCount });
    return result;
  } catch (err) {
    logger.error('Query error', { text: text.substring(0, 80), error: err.message });
    throw err;
  }
};

/**
 * Acquire a dedicated client for transaction support.
 * Caller MUST release the client when done: `client.release()`.
 *
 * @returns {Promise<pg.PoolClient>}
 */
const getClient = async () => {
  const client = await pool.connect();
  return client;
};

export { pool, query, getClient };
export default pool;
