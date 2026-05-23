import { query } from '../config/database.js';
import logger from '../utils/logger.js';

/**
 * Sanitize request body — strip sensitive fields before logging.
 *
 * @param {object} body
 * @returns {object} Sanitized copy
 */
const sanitizeBody = (body) => {
  if (!body || typeof body !== 'object') return {};

  const sanitized = { ...body };
  const sensitiveKeys = ['password', 'passwordHash', 'password_hash', 'token', 'refreshToken', 'secret', 'authorization'];

  for (const key of sensitiveKeys) {
    if (sanitized[key]) {
      sanitized[key] = '***REDACTED***';
    }
  }
  return sanitized;
};

/**
 * Factory middleware — creates an audit log entry after the route handler completes.
 *
 * Usage:
 *   router.post('/users', auditLog('user.create', 'user'), createUser);
 *
 * The middleware captures actor, IP, user-agent, sanitized body, and response status.
 * It writes to the audit_logs table asynchronously (fire-and-forget) so it doesn't
 * slow down the response.
 *
 * @param {string} action       - Action identifier (e.g. "user.create")
 * @param {string} resourceType - Resource type (e.g. "user")
 * @returns {import('express').RequestHandler}
 */
const auditLog = (action, resourceType) => {
  return (req, res, next) => {
    // Hook into the response "finish" event — fires after body is sent
    res.on('finish', async () => {
      try {
        // Only log if we have an authenticated user context
        const tenantId = req.user?.tenantId;
        if (!tenantId) return;

        const actorId = req.user?.userId || null;
        const resourceId = req.params?.id || req.body?.id || res.locals?.resourceId || null;
        const ip = req.ip || req.connection?.remoteAddress || null;
        const userAgent = req.headers['user-agent'] || null;
        const status = res.statusCode < 400 ? 'success' : 'failure';

        const details = {
          method: req.method,
          path: req.originalUrl,
          body: sanitizeBody(req.body),
          statusCode: res.statusCode,
        };

        await query(
          `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, ip_address, user_agent, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [tenantId, actorId, action, resourceType, resourceId, JSON.stringify(details), ip, userAgent, status]
        );
      } catch (err) {
        // Never let audit failures break the request
        logger.error('Failed to write audit log', { error: err.message, action, resourceType });
      }
    });

    next();
  };
};

export default auditLog;
