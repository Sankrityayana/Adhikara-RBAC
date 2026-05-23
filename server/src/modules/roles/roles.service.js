import { query } from '../../config/database.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';
import permissionCache from '../../utils/cache.js';

/**
 * Roles service — tenant-scoped CRUD, hierarchy management, and permission assignment.
 */
class RolesService {
  /**
   * List all roles for a tenant.
   *
   * @param {string} tenantId
   * @returns {Promise<object[]>}
   */
  async list(tenantId) {
    const result = await query(
      `SELECT r.id, r.name, r.display_name, r.description, r.parent_role_id,
              r.is_system, r.is_default, r.created_at, r.updated_at,
              pr.name AS parent_role_name,
              (SELECT COUNT(*) FROM user_roles ur WHERE ur.role_id = r.id) AS user_count
       FROM roles r
       LEFT JOIN roles pr ON pr.id = r.parent_role_id
       WHERE r.tenant_id = $1
       ORDER BY r.created_at ASC`,
      [tenantId]
    );
    return result.rows;
  }

  /**
   * Get a single role by ID.
   *
   * @param {string} tenantId
   * @param {string} roleId
   * @returns {Promise<object>}
   */
  async getById(tenantId, roleId) {
    const result = await query(
      `SELECT r.id, r.name, r.display_name, r.description, r.parent_role_id,
              r.is_system, r.is_default, r.created_at, r.updated_at,
              pr.name AS parent_role_name,
              (SELECT COUNT(*) FROM user_roles ur WHERE ur.role_id = r.id) AS user_count
       FROM roles r
       LEFT JOIN roles pr ON pr.id = r.parent_role_id
       WHERE r.id = $1 AND r.tenant_id = $2`,
      [roleId, tenantId]
    );

    if (result.rows.length === 0) {
      throw AppError.notFound('Role');
    }

    return result.rows[0];
  }

  /**
   * Create a new role.
   *
   * @param {string} tenantId
   * @param {object} data     - { name, displayName, description, parentRoleId, isDefault }
   * @param {string} actorId
   * @returns {Promise<object>}
   */
  async create(tenantId, data, actorId) {
    const { name, displayName, description, parentRoleId, isDefault } = data;

    // If parentRoleId is provided, verify it belongs to same tenant
    if (parentRoleId) {
      const parent = await query(
        'SELECT id FROM roles WHERE id = $1 AND tenant_id = $2',
        [parentRoleId, tenantId]
      );
      if (parent.rows.length === 0) {
        throw AppError.notFound('Parent role');
      }
    }

    // If this role is set as default, unset other defaults
    if (isDefault) {
      await query(
        'UPDATE roles SET is_default = false WHERE tenant_id = $1 AND is_default = true',
        [tenantId]
      );
    }

    const result = await query(
      `INSERT INTO roles (tenant_id, name, display_name, description, parent_role_id, is_system, is_default)
       VALUES ($1, $2, $3, $4, $5, false, $6)
       RETURNING id, name, display_name, description, parent_role_id, is_system, is_default, created_at`,
      [tenantId, name, displayName, description || null, parentRoleId || null, isDefault || false]
    );

    // Audit
    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'role.create', 'role', result.rows[0].id,
        JSON.stringify({ name, displayName }), 'success']
    );

    permissionCache.invalidateTenant(tenantId);
    logger.info('Role created', { roleId: result.rows[0].id, tenantId });

    return result.rows[0];
  }

  /**
   * Update a role.
   *
   * @param {string} tenantId
   * @param {string} roleId
   * @param {object} data
   * @param {string} actorId
   * @returns {Promise<object>}
   */
  async update(tenantId, roleId, data, actorId) {
    const role = await this.getById(tenantId, roleId);

    if (role.is_system) {
      throw AppError.forbidden('System roles cannot be modified');
    }

    const fields = [];
    const params = [];
    let idx = 1;

    if (data.displayName !== undefined) {
      fields.push(`display_name = $${idx++}`);
      params.push(data.displayName);
    }
    if (data.description !== undefined) {
      fields.push(`description = $${idx++}`);
      params.push(data.description);
    }
    if (data.parentRoleId !== undefined) {
      // Prevent circular references
      if (data.parentRoleId === roleId) {
        throw AppError.badRequest('A role cannot be its own parent');
      }
      if (data.parentRoleId) {
        const parent = await query(
          'SELECT id FROM roles WHERE id = $1 AND tenant_id = $2',
          [data.parentRoleId, tenantId]
        );
        if (parent.rows.length === 0) {
          throw AppError.notFound('Parent role');
        }
      }
      fields.push(`parent_role_id = $${idx++}`);
      params.push(data.parentRoleId || null);
    }
    if (data.isDefault !== undefined) {
      if (data.isDefault) {
        await query(
          'UPDATE roles SET is_default = false WHERE tenant_id = $1 AND is_default = true',
          [tenantId]
        );
      }
      fields.push(`is_default = $${idx++}`);
      params.push(data.isDefault);
    }

    if (fields.length === 0) {
      throw AppError.badRequest('No valid fields to update');
    }

    params.push(roleId, tenantId);
    const result = await query(
      `UPDATE roles SET ${fields.join(', ')}
       WHERE id = $${idx} AND tenant_id = $${idx + 1}
       RETURNING id, name, display_name, description, parent_role_id, is_system, is_default, updated_at`,
      params
    );

    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'role.update', 'role', roleId,
        JSON.stringify({ changes: data }), 'success']
    );

    permissionCache.invalidateTenant(tenantId);
    return result.rows[0];
  }

  /**
   * Delete a role.
   *
   * @param {string} tenantId
   * @param {string} roleId
   * @param {string} actorId
   */
  async remove(tenantId, roleId, actorId) {
    const role = await this.getById(tenantId, roleId);

    if (role.is_system) {
      throw AppError.forbidden('System roles cannot be deleted');
    }

    // Check if users are still assigned
    const users = await query(
      'SELECT COUNT(*) FROM user_roles WHERE role_id = $1',
      [roleId]
    );
    if (parseInt(users.rows[0].count, 10) > 0) {
      throw AppError.badRequest(
        `Cannot delete role — ${users.rows[0].count} user(s) still assigned. Revoke their assignments first.`
      );
    }

    // Unset parent_role_id on children
    await query(
      'UPDATE roles SET parent_role_id = NULL WHERE parent_role_id = $1 AND tenant_id = $2',
      [roleId, tenantId]
    );

    await query(
      'DELETE FROM roles WHERE id = $1 AND tenant_id = $2',
      [roleId, tenantId]
    );

    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'role.delete', 'role', roleId,
        JSON.stringify({ name: role.name }), 'success']
    );

    permissionCache.invalidateTenant(tenantId);
    logger.info('Role deleted', { roleId, tenantId });
  }

  /**
   * Get the role hierarchy tree for a tenant.
   *
   * @param {string} tenantId
   * @returns {Promise<object[]>} Nested tree structure
   */
  async getHierarchy(tenantId) {
    const result = await query(
      `SELECT r.id, r.name, r.display_name, r.parent_role_id, r.is_system, r.is_default,
              (SELECT COUNT(*) FROM user_roles ur WHERE ur.role_id = r.id) AS user_count
       FROM roles r
       WHERE r.tenant_id = $1
       ORDER BY r.created_at ASC`,
      [tenantId]
    );

    // Build tree from flat list
    const roles = result.rows;
    const roleMap = new Map();
    roles.forEach((r) => roleMap.set(r.id, { ...r, children: [] }));

    const tree = [];
    for (const role of roleMap.values()) {
      if (role.parent_role_id && roleMap.has(role.parent_role_id)) {
        roleMap.get(role.parent_role_id).children.push(role);
      } else {
        tree.push(role);
      }
    }

    return tree;
  }

  /**
   * Add a permission to a role.
   *
   * @param {string} tenantId
   * @param {string} roleId
   * @param {string} permissionId
   * @param {string} actorId
   */
  async addPermission(tenantId, roleId, permissionId, actorId) {
    const role = await this.getById(tenantId, roleId);

    // Verify permission exists
    const perm = await query('SELECT id, resource, action FROM permissions WHERE id = $1', [permissionId]);
    if (perm.rows.length === 0) {
      throw AppError.notFound('Permission');
    }

    // Check if already assigned
    const exists = await query(
      'SELECT 1 FROM role_permissions WHERE role_id = $1 AND permission_id = $2',
      [roleId, permissionId]
    );
    if (exists.rows.length > 0) {
      throw AppError.conflict('Permission already assigned to this role');
    }

    await query(
      'INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)',
      [roleId, permissionId]
    );

    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'permission.assign', 'role_permission', roleId,
        JSON.stringify({ permissionId, permission: `${perm.rows[0].resource}:${perm.rows[0].action}` }), 'success']
    );

    permissionCache.invalidateTenant(tenantId);
    logger.info('Permission added to role', { roleId, permissionId, tenantId });
  }

  /**
   * Remove a permission from a role.
   *
   * @param {string} tenantId
   * @param {string} roleId
   * @param {string} permissionId
   * @param {string} actorId
   */
  async removePermission(tenantId, roleId, permissionId, actorId) {
    await this.getById(tenantId, roleId);

    const result = await query(
      'DELETE FROM role_permissions WHERE role_id = $1 AND permission_id = $2 RETURNING *',
      [roleId, permissionId]
    );

    if (result.rowCount === 0) {
      throw AppError.notFound('Role-permission assignment');
    }

    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'permission.revoke', 'role_permission', roleId,
        JSON.stringify({ permissionId }), 'success']
    );

    permissionCache.invalidateTenant(tenantId);
    logger.info('Permission removed from role', { roleId, permissionId, tenantId });
  }

  /**
   * Get the direct permissions of a role (no inheritance).
   *
   * @param {string} tenantId
   * @param {string} roleId
   * @returns {Promise<object[]>}
   */
  async getRolePermissions(tenantId, roleId) {
    await this.getById(tenantId, roleId);

    const result = await query(
      `SELECT p.id, p.resource, p.action, p.description
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = $1
       ORDER BY p.resource, p.action`,
      [roleId]
    );

    return result.rows;
  }

  /**
   * Get effective permissions of a role including inherited ones via recursive CTE.
   *
   * @param {string} tenantId
   * @param {string} roleId
   * @returns {Promise<{ direct: object[], inherited: object[], effective: object[] }>}
   */
  async getEffectivePermissions(tenantId, roleId) {
    await this.getById(tenantId, roleId);

    // Direct permissions
    const directResult = await query(
      `SELECT p.id, p.resource, p.action, p.description
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = $1
       ORDER BY p.resource, p.action`,
      [roleId]
    );

    // All effective permissions (own + inherited via role hierarchy)
    const effectiveResult = await query(
      `WITH RECURSIVE role_tree AS (
         SELECT id, parent_role_id FROM roles WHERE id = $1 AND tenant_id = $2
         UNION
         SELECT r.id, r.parent_role_id
         FROM roles r
         INNER JOIN role_tree rt ON r.id = rt.parent_role_id
         WHERE r.tenant_id = $2
       )
       SELECT DISTINCT p.id, p.resource, p.action, p.description
       FROM role_tree rt
       JOIN role_permissions rp ON rp.role_id = rt.id
       JOIN permissions p ON p.id = rp.permission_id
       ORDER BY p.resource, p.action`,
      [roleId, tenantId]
    );

    const directIds = new Set(directResult.rows.map((p) => p.id));
    const inherited = effectiveResult.rows.filter((p) => !directIds.has(p.id));

    return {
      direct: directResult.rows,
      inherited,
      effective: effectiveResult.rows,
    };
  }
}

export default new RolesService();
