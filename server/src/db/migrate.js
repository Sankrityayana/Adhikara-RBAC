import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, query } from '../config/database.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Migration runner.
 *
 * - Ensures a `migrations` tracking table exists.
 * - Reads all .sql files from the migrations/ folder, sorted alphabetically.
 * - Skips files that have already been applied.
 * - Executes pending migrations inside a transaction.
 */
const migrate = async () => {
  const client = await pool.connect();

  try {
    // Ensure the tracking table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(255) NOT NULL UNIQUE,
        applied_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      );
    `);

    // Read migration files
    const migrationsDir = path.join(__dirname, 'migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    if (files.length === 0) {
      logger.info('No migration files found');
      return;
    }

    // Determine which have already been applied
    const { rows: applied } = await client.query('SELECT name FROM migrations ORDER BY id');
    const appliedSet = new Set(applied.map((r) => r.name));

    const pending = files.filter((f) => !appliedSet.has(f));

    if (pending.length === 0) {
      logger.info('All migrations are up to date');
      return;
    }

    logger.info(`Found ${pending.length} pending migration(s)`);

    for (const file of pending) {
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf-8');

      logger.info(`Applying migration: ${file}`);

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
        logger.info(`Migration applied: ${file}`);
      } catch (err) {
        await client.query('ROLLBACK');
        logger.error(`Migration failed: ${file}`, { error: err.message });
        throw err;
      }
    }

    logger.info('All migrations applied successfully');
  } finally {
    client.release();
    await pool.end();
  }
};

// Run when executed directly: node src/db/migrate.js
migrate()
  .then(() => {
    logger.info('Migration process complete');
    process.exit(0);
  })
  .catch((err) => {
    logger.error('Migration process failed', { error: err.message });
    process.exit(1);
  });

export default migrate;
