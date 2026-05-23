import app from './app.js';
import config from './config/env.js';
import logger from './utils/logger.js';
import { pool } from './config/database.js';

const PORT = config.port;

/**
 * Start the HTTP server and handle graceful shutdown.
 */
const server = app.listen(PORT, () => {
  logger.info(`🚀 Adhikara server running on port ${PORT}`);
  logger.info(`   Environment : ${config.nodeEnv}`);
  logger.info(`   Health check: http://localhost:${PORT}/health`);
  logger.info(`   API base    : http://localhost:${PORT}/api/v1`);
});

// ---------- Graceful Shutdown ----------

const shutdown = async (signal) => {
  logger.info(`${signal} received — shutting down gracefully...`);

  server.close(async () => {
    logger.info('HTTP server closed');

    try {
      await pool.end();
      logger.info('Database pool closed');
    } catch (err) {
      logger.error('Error closing database pool', { error: err.message });
    }

    process.exit(0);
  });

  // Force exit after 10 seconds if connections don't close
  setTimeout(() => {
    logger.error('Forced shutdown — connections did not close in time');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// ---------- Unhandled Errors ----------

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection', { reason: reason?.message || reason });
  // Let the process manager restart us
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception', { error: err.message, stack: err.stack });
  process.exit(1);
});

export default server;
