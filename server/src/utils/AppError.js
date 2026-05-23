/**
 * Custom application error class.
 * All operational errors (404, 400, 403, etc.) should use this class.
 * The global error handler distinguishes AppError from unexpected errors.
 *
 * @extends Error
 */
class AppError extends Error {
  /**
   * @param {string}  message      - Human-readable error message
   * @param {number}  statusCode   - HTTP status code (default 500)
   * @param {boolean} isOperational - true = expected / handled error (default true)
   * @param {any[]}   errors       - Optional array of detailed sub-errors (e.g. validation)
   */
  constructor(message, statusCode = 500, isOperational = true, errors = []) {
    super(message);

    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errors = errors;

    // Preserve the correct prototype chain for instanceof checks
    Object.setPrototypeOf(this, AppError.prototype);

    // Capture stack trace, omitting the constructor frame
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Factory: 400 Bad Request
   * @param {string} message
   * @param {any[]}  errors
   * @returns {AppError}
   */
  static badRequest(message = 'Bad request', errors = []) {
    return new AppError(message, 400, true, errors);
  }

  /**
   * Factory: 401 Unauthorized
   * @param {string} message
   * @returns {AppError}
   */
  static unauthorized(message = 'Unauthorized') {
    return new AppError(message, 401);
  }

  /**
   * Factory: 403 Forbidden
   * @param {string} message
   * @returns {AppError}
   */
  static forbidden(message = 'Forbidden — insufficient permissions') {
    return new AppError(message, 403);
  }

  /**
   * Factory: 404 Not Found
   * @param {string} resource
   * @returns {AppError}
   */
  static notFound(resource = 'Resource') {
    return new AppError(`${resource} not found`, 404);
  }

  /**
   * Factory: 409 Conflict
   * @param {string} message
   * @returns {AppError}
   */
  static conflict(message = 'Resource already exists') {
    return new AppError(message, 409);
  }

  /**
   * Factory: 429 Too Many Requests
   * @param {string} message
   * @returns {AppError}
   */
  static tooManyRequests(message = 'Too many requests — please try again later') {
    return new AppError(message, 429);
  }

  /**
   * Factory: 500 Internal Server Error (non-operational by default)
   * @param {string} message
   * @returns {AppError}
   */
  static internal(message = 'Internal server error') {
    return new AppError(message, 500, false);
  }
}

export default AppError;
