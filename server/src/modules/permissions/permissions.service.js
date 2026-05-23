import { query } from '../../config/database.js';

/**
 * Permissions service.
 * Permissions are shared across tenants — no tenant_id scoping needed for reads.
 */
class PermissionsService {
  /**
   * List all available permissions.
   *
   * @returns {Promise<object[]>}
   */
  async list() {
    const result = await query(
      `SELECT id, resource, action, description
       FROM permissions
       ORDER BY resource, action`
    );
    return result.rows;
  }

  /**
   * Get a role × permission matrix for a tenant.
   * Returns every role along with a boolean grid of which permissions it has.
   *
   * @param {string} tenantId
   * @returns {Promise<{ roles: object[], permissions: object[], matrix: object[] }>}
   */
  async getMatrix(tenantId) {
    // All permissions
    const permsResult = await query(
      'SELECT id, resource, action, description FROM permissions ORDER BY resource, action'
    );
    const permissions = permsResult.rows;

    // All roles for this tenant
    const rolesResult = await query(
      `SELECT id, name, display_name FROM roles WHERE tenant_id = $1 ORDER BY created_at ASC`,
      [tenantId]
    );
    const roles = rolesResult.rows;

    // All role-permission assignments for this tenant's roles
    const rpResult = await query(
      `SELECT rp.role_id, rp.permission_id
       FROM role_permissions rp
       JOIN roles r ON r.id = rp.role_id
       WHERE r.tenant_id = $1`,
      [tenantId]
    );

    // Build a quick lookup: "roleId:permissionId" -> true
    const assignedSet = new Set(
      rpResult.rows.map((rp) => `${rp.role_id}:${rp.permission_id}`)
    );

    // Build the matrix: for each role, produce a row with permission flags
    const matrix = roles.map((role) => ({
      roleId: role.id,
      roleName: role.name,
      roleDisplayName: role.display_name,
      permissions: permissions.map((perm) => ({
        permissionId: perm.id,
        permission: `${perm.resource}:${perm.action}`,
        granted: assignedSet.has(`${role.id}:${perm.id}`),
      })),
    }));

    return { roles, permissions, matrix };
  }
}

export default new PermissionsService();
