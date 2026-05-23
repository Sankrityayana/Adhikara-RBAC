import AppError from '../utils/AppError.js';

/**
 * Factory: require a single permission ("resource:action").
 *
 * @param {string} resource - e.g. "users"
 * @param {string} action   - e.g. "create"
 * @returns {import('express').RequestHandler}
 */
export const requirePermission = (resource, action) => {
  const required = `${resource}:${action}`;

  return (req, _res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentication required'));
    }

    const { permissions } = req.user;

    if (!permissions.includes(required)) {
      return next(
        AppError.forbidden(`Missing required permission: ${required}`)
      );
    }

    next();
  };
};

/**
 * Factory: require ANY ONE of the listed permissions.
 *
 * @param {string[]} permissionList - e.g. ["users:create", "users:update"]
 * @returns {import('express').RequestHandler}
 */
export const requireAnyPermission = (permissionList) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentication required'));
    }

    const { permissions } = req.user;
    const hasAny = permissionList.some((p) => permissions.includes(p));

    if (!hasAny) {
      return next(
        AppError.forbidden(
          `Requires at least one of: ${permissionList.join(', ')}`
        )
      );
    }

    next();
  };
};

/**
 * Factory: require ALL listed permissions.
 *
 * @param {string[]} permissionList - e.g. ["audit:read", "audit:export"]
 * @returns {import('express').RequestHandler}
 */
export const requireAllPermissions = (permissionList) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentication required'));
    }

    const { permissions } = req.user;
    const missing = permissionList.filter((p) => !permissions.includes(p));

    if (missing.length > 0) {
      return next(
        AppError.forbidden(`Missing required permissions: ${missing.join(', ')}`)
      );
    }

    next();
  };
};
