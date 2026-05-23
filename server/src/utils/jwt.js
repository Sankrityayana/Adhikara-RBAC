import jwt from 'jsonwebtoken';
import config from '../config/env.js';

/**
 * Generate a short-lived access token.
 * Payload includes: userId, tenantId, email, roles, permissions.
 *
 * @param {object} payload
 * @param {string} payload.userId
 * @param {string} payload.tenantId
 * @param {string} payload.email
 * @param {string[]} payload.roles       - Array of role names
 * @param {string[]} payload.permissions - Array of "resource:action" strings
 * @returns {string} Signed JWT
 */
export const generateAccessToken = (payload) => {
  return jwt.sign(
    {
      userId: payload.userId,
      tenantId: payload.tenantId,
      email: payload.email,
      roles: payload.roles,
      permissions: payload.permissions,
    },
    config.jwt.accessSecret,
    { expiresIn: config.jwt.accessExpiry }
  );
};

/**
 * Generate a long-lived refresh token.
 * Contains only userId and tenantId to keep it lightweight.
 *
 * @param {object} payload
 * @param {string} payload.userId
 * @param {string} payload.tenantId
 * @returns {string} Signed JWT
 */
export const generateRefreshToken = (payload) => {
  return jwt.sign(
    {
      userId: payload.userId,
      tenantId: payload.tenantId,
    },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiry }
  );
};

/**
 * Verify and decode an access token.
 *
 * @param {string} token - Raw JWT string
 * @returns {object} Decoded payload
 * @throws {jwt.JsonWebTokenError|jwt.TokenExpiredError}
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, config.jwt.accessSecret);
};

/**
 * Verify and decode a refresh token.
 *
 * @param {string} token - Raw JWT string
 * @returns {object} Decoded payload
 * @throws {jwt.JsonWebTokenError|jwt.TokenExpiredError}
 */
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, config.jwt.refreshSecret);
};
