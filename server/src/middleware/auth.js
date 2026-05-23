import { verifyAccessToken } from '../utils/jwt.js';
import AppError from '../utils/AppError.js';

/**
 * Express middleware — authenticate requests via Bearer JWT.
 *
 * Extracts the token from the `Authorization: Bearer <token>` header,
 * verifies it, and attaches the decoded payload to `req.user`.
 *
 * req.user shape:
 *   { userId, tenantId, email, roles: string[], permissions: string[] }
 */
const authenticateToken = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw AppError.unauthorized('Authorization header is missing');
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw AppError.unauthorized('Authorization header must be: Bearer <token>');
    }

    const token = parts[1];
    const decoded = verifyAccessToken(token);

    // Attach user context to the request
    req.user = {
      userId: decoded.userId,
      tenantId: decoded.tenantId,
      email: decoded.email,
      roles: decoded.roles || [],
      permissions: decoded.permissions || [],
    };

    next();
  } catch (err) {
    // Let the global error handler deal with JWT-specific errors
    if (err instanceof AppError) {
      return next(err);
    }
    // jsonwebtoken throws its own error types
    return next(err);
  }
};

export default authenticateToken;
