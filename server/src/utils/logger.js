import winston from 'winston';
import config from '../config/env.js';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

/**
 * Custom log format for console output.
 * Produces: "2024-01-15 10:30:00 [INFO]: Server started on port 3001"
 */
const consoleFormat = printf(({ level, message, timestamp: ts, stack, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${ts} [${level}]: ${stack || message}${metaStr}`;
});

/**
 * Application-wide Winston logger.
 *
 * Transports:
 * - Console: colorized, human-readable (all levels)
 * - File:    JSON, error-level only → logs/error.log
 * - File:    JSON, all levels       → logs/combined.log
 */
const logger = winston.createLogger({
  level: config.logLevel,
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
  ),
  defaultMeta: { service: 'adhikara' },
  transports: [
    // Console — always active
    new winston.transports.Console({
      format: combine(colorize(), consoleFormat),
    }),

    // Error log file
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: combine(json()),
      maxsize: 5 * 1024 * 1024, // 5 MB
      maxFiles: 5,
    }),

    // Combined log file
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: combine(json()),
      maxsize: 10 * 1024 * 1024, // 10 MB
      maxFiles: 5,
    }),
  ],
});

export default logger;
