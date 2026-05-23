import { query, getClient } from '../../config/database.js';
import { hashPassword } from '../../utils/password.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';
import permissionCache from '../../utils/cache.js';

/**
 * Users service — all operations are tenant-scoped.
 */
class UsersService {
  /**
   * List users with filtering and pagination.
   *
   * @param {string} tenantId
   * @param {object} filters        - { search, status, roleId }
   * @param {object} pagination     - { page, limit }
   * @returns {Promise<{ users: object[], total: number }>}
   */
  async list(tenantId, filters = {}, pagination = {}) {
    const { search, status, roleId } = filters;
    const page = Math.max(1, parseInt(pagination.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 20));
    const offset = (page - 1) * limit;

    let whereClauses = ['u.tenant_id = $1'];
    const params = [tenantId];
    let paramIdx = 2;

    if (search) {
      whereClauses.push(
        `(u.email ILIKE $${paramIdx} OR u.first_name ILIKE $${paramIdx} OR u.last_name ILIKE $${paramIdx})`
      );
      params.push(`%${search}%`);
      paramIdx++;
    }

    if (status) {
      whereClauses.push(`u.status = $${paramIdx}`);
      params.push(status);
      paramIdx++;
    }

    if (roleId) {
      whereClauses.push(`EXISTS (SELECT 1 FROM user_roles ur2 WHERE ur2.user_id = u.id AND ur2.role_id = $${paramIdx})`);
      params.push(roleId);
      paramIdx++;
    }

    const whereSQL = whereClauses.join(' AND ');

    // Count
    const countResult = await query(
      `SELECT COUNT(*) FROM users u WHERE ${whereSQL}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    // Fetch
    const usersResult = await query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.avatar_url, u.status,
              u.last_login_at, u.created_at, u.updated_at,
              COALESCE(
                json_agg(
                  json_build_object('id', r.id, 'name', r.name, 'displayName', r.display_name)
                ) FILTER (WHERE r.id IS NOT NULL), '[]'
              ) AS roles
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       WHERE ${whereSQL}
       GROUP BY u.id
       ORDER BY u.created_at DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, limit, offset]
    );

    return { users: usersResult.rows, total };
  }

  /**
   * Get a single user by ID (tenant-scoped).
   *
   * @param {string} tenantId
   * @param {string} userId
   * @returns {Promise<object>}
   */
  async getById(tenantId, userId) {
    const result = await query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.avatar_url, u.status,
              u.last_login_at, u.failed_login_attempts, u.locked_until,
              u.created_at, u.updated_at,
              COALESCE(
                json_agg(
                  json_build_object('id', r.id, 'name', r.name, 'displayName', r.display_name)
                ) FILTER (WHERE r.id IS NOT NULL), '[]'
              ) AS roles
       FROM users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       WHERE u.id = $1 AND u.tenant_id = $2
       GROUP BY u.id`,
      [userId, tenantId]
    );

    if (result.rows.length === 0) {
      throw AppError.notFound('User');
    }

    return result.rows[0];
  }

  /**
   * Create a new user within a tenant.
   *
   * @param {string} tenantId
   * @param {object} data      - { email, password, firstName, lastName, status, roleId }
   * @param {string} actorId   - ID of the user performing the action
   * @returns {Promise<object>}
   */
  async create(tenantId, data, actorId) {
    const { email, password, firstName, lastName, status = 'active', roleId } = data;

    // Check uniqueness
    const existing = await query(
      'SELECT id FROM users WHERE tenant_id = $1 AND email = $2',
      [tenantId, email]
    );
    if (existing.rows.length > 0) {
      throw AppError.conflict('A user with this email already exists in this tenant');
    }

    const client = await getClient();
    try {
      await client.query('BEGIN');

      const hash = await hashPassword(password);
      const result = await client.query(
        `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, tenant_id, email, first_name, last_name, status, created_at`,
        [tenantId, email, hash, firstName, lastName, status]
      );
      const user = result.rows[0];

      // Assign role if provided, otherwise assign default
      if (roleId) {
        await client.query(
          'INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES ($1, $2, $3)',
          [user.id, roleId, actorId]
        );
      } else {
        const defaultRole = await client.query(
          'SELECT id FROM roles WHERE tenant_id = $1 AND is_default = true LIMIT 1',
          [tenantId]
        );
        if (defaultRole.rows.length > 0) {
          await client.query(
            'INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES ($1, $2, $3)',
            [user.id, defaultRole.rows[0].id, actorId]
          );
        }
      }

      // Audit
      await client.query(
        `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [tenantId, actorId, 'user.create', 'user', user.id,
          JSON.stringify({ email, firstName, lastName, status }), 'success']
      );

      await client.query('COMMIT');

      logger.info('User created', { userId: user.id, tenantId });
      return user;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Update a user.
   *
   * @param {string} tenantId
   * @param {string} userId
   * @param {object} data     - Fields to update
   * @param {string} actorId
   * @returns {Promise<object>}
   */
  async update(tenantId, userId, data, actorId) {
    // Ensure user exists in this tenant
    await this.getById(tenantId, userId);

    const fields = [];
    const params = [];
    let idx = 1;

    if (data.firstName !== undefined) {
      fields.push(`first_name = $${idx++}`);
      params.push(data.firstName);
    }
    if (data.lastName !== undefined) {
      fields.push(`last_name = $${idx++}`);
      params.push(data.lastName);
    }
    if (data.avatarUrl !== undefined) {
      fields.push(`avatar_url = $${idx++}`);
      params.push(data.avatarUrl);
    }
    if (data.status !== undefined) {
      fields.push(`status = $${idx++}`);
      params.push(data.status);
    }

    if (fields.length === 0) {
      throw AppError.badRequest('No valid fields to update');
    }

    params.push(userId, tenantId);
    const result = await query(
      `UPDATE users SET ${fields.join(', ')}
       WHERE id = $${idx} AND tenant_id = $${idx + 1}
       RETURNING id, email, first_name, last_name, avatar_url, status, updated_at`,
      params
    );

    // Audit
    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'user.update', 'user', userId,
        JSON.stringify({ changes: data }), 'success']
    );

    permissionCache.invalidateUser(userId);

    return result.rows[0];
  }

  /**
   * Delete (hard remove) a user.
   *
   * @param {string} tenantId
   * @param {string} userId
   * @param {string} actorId
   */
  async remove(tenantId, userId, actorId) {
    if (userId === actorId) {
      throw AppError.badRequest('You cannot delete your own account');
    }

    const user = await this.getById(tenantId, userId);

    await query(
      'DELETE FROM users WHERE id = $1 AND tenant_id = $2',
      [userId, tenantId]
    );

    // Audit
    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'user.delete', 'user', userId,
        JSON.stringify({ email: user.email }), 'success']
    );

    permissionCache.invalidateUser(userId);
    logger.info('User deleted', { userId, tenantId });
  }

  /**
   * Update a user's status.
   *
   * @param {string} tenantId
   * @param {string} userId
   * @param {string} status   - 'active' | 'suspended' | 'pending'
   * @param {string} actorId
   * @returns {Promise<object>}
   */
  async updateStatus(tenantId, userId, status, actorId) {
    await this.getById(tenantId, userId);

    const result = await query(
      `UPDATE users SET status = $1
       WHERE id = $2 AND tenant_id = $3
       RETURNING id, email, status, updated_at`,
      [status, userId, tenantId]
    );

    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'user.status_change', 'user', userId,
        JSON.stringify({ newStatus: status }), 'success']
    );

    permissionCache.invalidateUser(userId);
    return result.rows[0];
  }

  /**
   * Assign a role to a user.
   *
   * @param {string} tenantId
   * @param {string} userId
   * @param {string} roleId
   * @param {string} actorId
   */
  async assignRole(tenantId, userId, roleId, actorId) {
    await this.getById(tenantId, userId);

    // Verify role belongs to the same tenant
    const roleResult = await query(
      'SELECT id, name FROM roles WHERE id = $1 AND tenant_id = $2',
      [roleId, tenantId]
    );
    if (roleResult.rows.length === 0) {
      throw AppError.notFound('Role');
    }

    // Check if already assigned
    const exists = await query(
      'SELECT 1 FROM user_roles WHERE user_id = $1 AND role_id = $2',
      [userId, roleId]
    );
    if (exists.rows.length > 0) {
      throw AppError.conflict('User already has this role');
    }

    await query(
      'INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES ($1, $2, $3)',
      [userId, roleId, actorId]
    );

    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'role.assign', 'user_role', userId,
        JSON.stringify({ roleId, roleName: roleResult.rows[0].name }), 'success']
    );

    permissionCache.invalidateUser(userId);
    logger.info('Role assigned to user', { userId, roleId, tenantId });
  }

  /**
   * Revoke a role from a user.
   *
   * @param {string} tenantId
   * @param {string} userId
   * @param {string} roleId
   * @param {string} actorId
   */
  async revokeRole(tenantId, userId, roleId, actorId) {
    await this.getById(tenantId, userId);

    const result = await query(
      'DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2 RETURNING *',
      [userId, roleId]
    );

    if (result.rowCount === 0) {
      throw AppError.notFound('User-role assignment');
    }

    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'role.revoke', 'user_role', userId,
        JSON.stringify({ roleId }), 'success']
    );

    permissionCache.invalidateUser(userId);
    logger.info('Role revoked from user', { userId, roleId, tenantId });
  }

  /**
   * Get all roles assigned to a user.
   *
   * @param {string} tenantId
   * @param {string} userId
   * @returns {Promise<object[]>}
   */
  async getUserRoles(tenantId, userId) {
    await this.getById(tenantId, userId);

    const result = await query(
      `SELECT r.id, r.name, r.display_name, r.description, r.is_system, r.is_default,
              ur.assigned_at, ur.assigned_by,
              ab.email AS assigned_by_email
       FROM user_roles ur
       JOIN roles r ON r.id = ur.role_id
       LEFT JOIN users ab ON ab.id = ur.assigned_by
       WHERE ur.user_id = $1 AND r.tenant_id = $2
       ORDER BY ur.assigned_at DESC`,
      [userId, tenantId]
    );

    return result.rows;
  }

  /**
   * Get active sessions for a user.
   *
   * @param {string} tenantId
   * @param {string} userId
   * @returns {Promise<object[]>}
   */
  async getUserSessions(tenantId, userId) {
    await this.getById(tenantId, userId);

    const result = await query(
      `SELECT id, ip_address, user_agent, last_active_at, created_at
       FROM sessions
       WHERE user_id = $1 AND tenant_id = $2
       ORDER BY last_active_at DESC`,
      [userId, tenantId]
    );

    return result.rows;
  }
}

export default new UsersService();
