import { query, getClient } from '../../config/database.js';
import { hashPassword, comparePassword, validatePasswordStrength } from '../../utils/password.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../utils/jwt.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';
import crypto from 'crypto';

/**
 * Hash a refresh token for secure storage (SHA-256).
 * @param {string} token
 * @returns {string}
 */
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Build the access token payload (roles + permissions) for a user.
 * Uses a recursive CTE to resolve inherited permissions through the role hierarchy.
 *
 * @param {string} userId
 * @param {string} tenantId
 * @returns {Promise<{ roles: string[], permissions: string[] }>}
 */
const buildTokenPayload = async (userId, tenantId) => {
  // Get role names
  const rolesResult = await query(
    `SELECT r.name
     FROM user_roles ur
     JOIN roles r ON r.id = ur.role_id
     WHERE ur.user_id = $1 AND r.tenant_id = $2`,
    [userId, tenantId]
  );
  const roles = rolesResult.rows.map((r) => r.name);

  // Get effective permissions (own + inherited through role hierarchy)
  const permsResult = await query(
    `WITH RECURSIVE role_tree AS (
       -- Base: direct roles assigned to the user
       SELECT r.id, r.parent_role_id
       FROM user_roles ur
       JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = $1 AND r.tenant_id = $2

       UNION

       -- Recurse: walk up the parent chain
       SELECT r.id, r.parent_role_id
       FROM roles r
       INNER JOIN role_tree rt ON r.id = rt.parent_role_id
       WHERE r.tenant_id = $2
     )
     SELECT DISTINCT p.resource, p.action
     FROM role_tree rt
     JOIN role_permissions rp ON rp.role_id = rt.id
     JOIN permissions p ON p.id = rp.permission_id`,
    [userId, tenantId]
  );
  const permissions = permsResult.rows.map((p) => `${p.resource}:${p.action}`);

  return { roles, permissions };
};

/**
 * Authentication service.
 * Handles register, login, token refresh, logout, and profile retrieval.
 */
class AuthService {
  /**
   * Register a new user within a tenant.
   *
   * @param {object} data
   * @param {string} data.email
   * @param {string} data.password
   * @param {string} data.firstName
   * @param {string} data.lastName
   * @param {string} data.tenantSlug
   * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
   */
  async register(data) {
    const { email, password, firstName, lastName, tenantSlug } = data;

    // Validate password strength
    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      throw AppError.badRequest('Password does not meet requirements', strength.errors);
    }

    // Find tenant
    const tenantResult = await query(
      'SELECT id, is_active FROM tenants WHERE slug = $1',
      [tenantSlug]
    );
    if (tenantResult.rows.length === 0) {
      throw AppError.notFound('Tenant');
    }
    const tenant = tenantResult.rows[0];
    if (!tenant.is_active) {
      throw AppError.badRequest('Tenant is not active');
    }

    // Check uniqueness
    const existing = await query(
      'SELECT id FROM users WHERE tenant_id = $1 AND email = $2',
      [tenant.id, email]
    );
    if (existing.rows.length > 0) {
      throw AppError.conflict('A user with this email already exists in this tenant');
    }

    const client = await getClient();
    try {
      await client.query('BEGIN');

      // Create user
      const hash = await hashPassword(password);
      const userResult = await client.query(
        `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, status)
         VALUES ($1, $2, $3, $4, $5, 'pending')
         RETURNING id, tenant_id, email, first_name, last_name, status, created_at`,
        [tenant.id, email, hash, firstName, lastName]
      );
      const user = userResult.rows[0];

      // Assign default role
      const defaultRole = await client.query(
        'SELECT id FROM roles WHERE tenant_id = $1 AND is_default = true LIMIT 1',
        [tenant.id]
      );
      if (defaultRole.rows.length > 0) {
        await client.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
          [user.id, defaultRole.rows[0].id]
        );
      }

      // Audit log
      await client.query(
        `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [tenant.id, user.id, 'user.register', 'user', user.id,
          JSON.stringify({ email }), 'success']
      );

      await client.query('COMMIT');

      // Generate tokens
      const { roles, permissions } = await buildTokenPayload(user.id, tenant.id);

      const accessToken = generateAccessToken({
        userId: user.id,
        tenantId: tenant.id,
        email: user.email,
        roles,
        permissions,
      });

      const refreshToken = generateRefreshToken({
        userId: user.id,
        tenantId: tenant.id,
      });

      // Store hashed refresh token
      const tokenHash = hashToken(refreshToken);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      await query(
        'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [user.id, tokenHash, expiresAt]
      );

      return {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          status: user.status,
          roles,
          permissions,
        },
        accessToken,
        refreshToken,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Authenticate a user and return tokens.
   *
   * @param {string} email
   * @param {string} password
   * @param {string} tenantSlug
   * @param {string} ip
   * @param {string} userAgent
   * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
   */
  async login(email, password, tenantSlug, ip, userAgent) {
    // Find tenant
    const tenantResult = await query(
      'SELECT id, is_active FROM tenants WHERE slug = $1',
      [tenantSlug]
    );
    if (tenantResult.rows.length === 0) {
      throw AppError.unauthorized('Invalid credentials');
    }
    const tenant = tenantResult.rows[0];
    if (!tenant.is_active) {
      throw AppError.unauthorized('Tenant is not active');
    }

    // Find user
    const userResult = await query(
      `SELECT id, tenant_id, email, password_hash, first_name, last_name,
              status, failed_login_attempts, locked_until
       FROM users
       WHERE tenant_id = $1 AND email = $2`,
      [tenant.id, email]
    );
    if (userResult.rows.length === 0) {
      throw AppError.unauthorized('Invalid credentials');
    }
    const user = userResult.rows[0];

    // Check account lock
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      throw AppError.unauthorized('Account is temporarily locked. Please try again later.');
    }

    // Check status
    if (user.status === 'suspended') {
      throw AppError.unauthorized('Account is suspended. Contact your administrator.');
    }

    // Verify password
    const passwordValid = await comparePassword(password, user.password_hash);
    if (!passwordValid) {
      // Increment failed attempts
      const attempts = user.failed_login_attempts + 1;
      const lockUntil = attempts >= 5
        ? new Date(Date.now() + 30 * 60 * 1000) // Lock for 30 min after 5 failures
        : null;

      await query(
        'UPDATE users SET failed_login_attempts = $1, locked_until = $2 WHERE id = $3',
        [attempts, lockUntil, user.id]
      );

      // Audit the failed login
      await query(
        `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, ip_address, user_agent, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [tenant.id, user.id, 'user.login', 'auth', user.id,
          JSON.stringify({ reason: 'invalid_password', attempts }), ip, userAgent, 'failure']
      );

      throw AppError.unauthorized('Invalid credentials');
    }

    // Reset failed attempts on success
    await query(
      `UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW()
       WHERE id = $1`,
      [user.id]
    );

    // Build token payload
    const { roles, permissions } = await buildTokenPayload(user.id, tenant.id);

    const accessToken = generateAccessToken({
      userId: user.id,
      tenantId: tenant.id,
      email: user.email,
      roles,
      permissions,
    });

    const refreshToken = generateRefreshToken({
      userId: user.id,
      tenantId: tenant.id,
    });

    // Store hashed refresh token
    const tokenHash = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, tokenHash, expiresAt]
    );

    // Create session
    await query(
      `INSERT INTO sessions (user_id, tenant_id, ip_address, user_agent)
       VALUES ($1, $2, $3, $4)`,
      [user.id, tenant.id, ip, userAgent]
    );

    // Audit log
    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, ip_address, user_agent, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [tenant.id, user.id, 'user.login', 'auth', user.id,
        JSON.stringify({ email }), ip, userAgent, 'success']
    );

    logger.info('User logged in', { userId: user.id, email: user.email });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        status: user.status,
        roles,
        permissions,
      },
      accessToken,
      refreshToken,
    };
  }

  /**
   * Refresh an access token using a valid refresh token.
   *
   * @param {string} token - Raw refresh token
   * @returns {Promise<{ accessToken: string, refreshToken: string }>}
   */
  async refreshToken(token) {
    // Verify JWT signature
    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      throw AppError.unauthorized('Invalid refresh token');
    }

    // Check token hash in DB
    const tokenHash = hashToken(token);
    const tokenResult = await query(
      'SELECT id, user_id, expires_at, revoked FROM refresh_tokens WHERE token_hash = $1',
      [tokenHash]
    );
    if (tokenResult.rows.length === 0) {
      throw AppError.unauthorized('Refresh token not found');
    }

    const storedToken = tokenResult.rows[0];
    if (storedToken.revoked) {
      throw AppError.unauthorized('Refresh token has been revoked');
    }
    if (new Date(storedToken.expires_at) < new Date()) {
      throw AppError.unauthorized('Refresh token has expired');
    }

    // Revoke the old token (rotation)
    await query(
      'UPDATE refresh_tokens SET revoked = true WHERE id = $1',
      [storedToken.id]
    );

    // Build new tokens
    const { roles, permissions } = await buildTokenPayload(decoded.userId, decoded.tenantId);

    // Get user email
    const userResult = await query('SELECT email FROM users WHERE id = $1', [decoded.userId]);
    const email = userResult.rows[0]?.email || '';

    const newAccessToken = generateAccessToken({
      userId: decoded.userId,
      tenantId: decoded.tenantId,
      email,
      roles,
      permissions,
    });

    const newRefreshToken = generateRefreshToken({
      userId: decoded.userId,
      tenantId: decoded.tenantId,
    });

    // Store new refresh token
    const newTokenHash = hashToken(newRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [decoded.userId, newTokenHash, expiresAt]
    );

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Log out — revoke refresh token and clean up session.
   *
   * @param {string} userId
   * @param {string} refreshToken - Raw refresh token
   */
  async logout(userId, refreshToken) {
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await query(
        'UPDATE refresh_tokens SET revoked = true WHERE token_hash = $1 AND user_id = $2',
        [tokenHash, userId]
      );
    }

    // Delete most recent session for the user
    await query(
      `DELETE FROM sessions WHERE id = (
         SELECT id FROM sessions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1
       )`,
      [userId]
    );

    // Audit log
    const userResult = await query('SELECT tenant_id FROM users WHERE id = $1', [userId]);
    if (userResult.rows.length > 0) {
      await query(
        `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [userResult.rows[0].tenant_id, userId, 'user.logout', 'auth', userId, 'success']
      );
    }

    logger.info('User logged out', { userId });
  }

  /**
   * Get the authenticated user's profile with resolved roles and permissions.
   *
   * @param {string} userId
   * @returns {Promise<object>}
   */
  async getProfile(userId) {
    const userResult = await query(
      `SELECT u.id, u.tenant_id, u.email, u.first_name, u.last_name, u.avatar_url,
              u.status, u.last_login_at, u.created_at,
              t.name AS tenant_name, t.slug AS tenant_slug
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.id = $1`,
      [userId]
    );
    if (userResult.rows.length === 0) {
      throw AppError.notFound('User');
    }
    const user = userResult.rows[0];

    const { roles, permissions } = await buildTokenPayload(user.id, user.tenant_id);

    return {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      avatarUrl: user.avatar_url,
      status: user.status,
      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,
      tenant: {
        id: user.tenant_id,
        name: user.tenant_name,
        slug: user.tenant_slug,
      },
      roles,
      permissions,
    };
  }
}

export default new AuthService();
