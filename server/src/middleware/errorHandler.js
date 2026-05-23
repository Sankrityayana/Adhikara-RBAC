import logger from '../utils/logger.js';
import AppError from '../utils/AppError.js';
import config from '../config/env.js';

/**
 * Global error-handling middleware for Express.
 * Must be registered LAST with `app.use(errorHandler)`.
 *
 * Handles:
 *  - AppError (operational)
 *  - Joi validation errors
 *  - JWT errors (expired, malformed)
 *  - PostgreSQL errors (unique violation, FK violation)
 *  - Unknown / programmer errors
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  // Default values
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];
  let isOperational = err.isOperational || false;

  // ---- Joi validation errors ----
  if (err.isJoi || err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation error';
    errors = err.details
      ? err.details.map((d) => ({
          field: d.context?.key || d.path?.join('.'),
          message: d.message,
        }))
      : [{ message: err.message }];
    isOperational = true;
  }

  // ---- JWT errors ----
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    isOperational = true;
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token has expired';
    isOperational = true;
  }

  // ---- PostgreSQL errors ----
  if (err.code === '23505') {
    // unique_violation
    statusCode = 409;
    message = 'Resource already exists';
    isOperational = true;
    const detail = err.detail || '';
    errors = [{ message: detail }];
  }
  if (err.code === '23503') {
    // foreign_key_violation
    statusCode = 400;
    message = 'Referenced resource does not exist';
    isOperational = true;
  }

  // ---- Log ----
  if (!isOperational) {
    logger.error('Unhandled error', {
      message: err.message,
      stack: err.stack,
      path: req.originalUrl,
      method: req.method,
    });
  } else {
    logger.warn('Operational error', {
      statusCode,
      message,
      path: req.originalUrl,
    });
  }

  // ---- Response ----
  const body = {
    success: false,
    error: message,
  };

  if (errors.length > 0) {
    body.errors = errors;
  }

  // Only include stack traces in development for non-operational errors
  if (config.nodeEnv === 'development' && !isOperational) {
    body.stack = err.stack;
  }

  return res.status(statusCode).json(body);
};

export default errorHandler;
