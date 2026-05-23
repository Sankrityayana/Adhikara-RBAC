import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

// Load .env from the server root directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Validated and typed application configuration.
 * All environment variables are centralized here — never read process.env directly elsewhere.
 * @type {object}
 */
const config = {
  /** @type {'development'|'production'|'test'} */
  nodeEnv: process.env.NODE_ENV || 'development',

  /** @type {number} HTTP port the server listens on */
  port: parseInt(process.env.PORT, 10) || 3001,

  /** Database connection settings */
  db: {
    /** If DATABASE_URL is set (e.g. Supabase), it takes priority over individual vars */
    connectionString: process.env.DATABASE_URL || null,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    name: process.env.DB_NAME || 'adhikara_rbac',
    user: process.env.DB_USER || 'adhikara',
    password: process.env.DB_PASSWORD || 'adhikara_secure_pass_2025',
  },

  /** JWT configuration */
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'default-access-secret-change-me-in-production-32',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret-change-me-in-production-32',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },

  /** Bcrypt hashing rounds */
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 12,

  /** Rate limiting */
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  },

  /** Logging level */
  logLevel: process.env.LOG_LEVEL || 'debug',

  /** CORS allowed origin(s) */
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

// ---------- Validation ----------
const requiredEnvVars = [
  { key: 'JWT_ACCESS_SECRET', value: config.jwt.accessSecret },
  { key: 'JWT_REFRESH_SECRET', value: config.jwt.refreshSecret },
];

const missing = requiredEnvVars
  .filter(({ value }) => !value || value.length < 16)
  .map(({ key }) => key);

if (config.nodeEnv === 'production' && missing.length > 0) {
  throw new Error(
    `Missing or insecure environment variables in production: ${missing.join(', ')}. Each secret must be ≥ 16 characters.`
  );
}

export default config;
