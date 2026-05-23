import { query } from '../../config/database.js';
import AppError from '../../utils/AppError.js';

/**
 * Tenants service — read and update operations for the authenticated tenant.
 */
class TenantsService {
  /**
   * Get tenant by ID.
   *
   * @param {string} tenantId
   * @returns {Promise<object>}
   */
  async getById(tenantId) {
    const result = await query(
      `SELECT id, name, slug, domain, logo_url, plan, is_active, settings, created_at, updated_at
       FROM tenants
       WHERE id = $1`,
      [tenantId]
    );

    if (result.rows.length === 0) {
      throw AppError.notFound('Tenant');
    }

    return result.rows[0];
  }

  /**
   * Update tenant details.
   *
   * @param {string} tenantId
   * @param {object} data     - { name, domain, logoUrl, plan, settings }
   * @param {string} actorId
   * @returns {Promise<object>}
   */
  async update(tenantId, data, actorId) {
    await this.getById(tenantId);

    const fields = [];
    const params = [];
    let idx = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${idx++}`);
      params.push(data.name);
    }
    if (data.domain !== undefined) {
      fields.push(`domain = $${idx++}`);
      params.push(data.domain);
    }
    if (data.logoUrl !== undefined) {
      fields.push(`logo_url = $${idx++}`);
      params.push(data.logoUrl);
    }
    if (data.plan !== undefined) {
      fields.push(`plan = $${idx++}`);
      params.push(data.plan);
    }
    if (data.settings !== undefined) {
      fields.push(`settings = $${idx++}`);
      params.push(JSON.stringify(data.settings));
    }

    if (fields.length === 0) {
      throw AppError.badRequest('No valid fields to update');
    }

    params.push(tenantId);
    const result = await query(
      `UPDATE tenants SET ${fields.join(', ')}
       WHERE id = $${idx}
       RETURNING id, name, slug, domain, logo_url, plan, is_active, settings, updated_at`,
      params
    );

    // Audit
    await query(
      `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, actorId, 'tenant.update', 'tenant', tenantId,
        JSON.stringify({ changes: data }), 'success']
    );

    return result.rows[0];
  }

  /**
   * Get tenant statistics.
   *
   * @param {string} tenantId
   * @returns {Promise<object>}
   */
  async getStats(tenantId) {
    const [usersCount, rolesCount, activeSessionsCount] = await Promise.all([
      query('SELECT COUNT(*) FROM users WHERE tenant_id = $1', [tenantId]),
      query('SELECT COUNT(*) FROM roles WHERE tenant_id = $1', [tenantId]),
      query('SELECT COUNT(*) FROM sessions WHERE tenant_id = $1', [tenantId]),
    ]);

    const statusBreakdown = await query(
      `SELECT status, COUNT(*) AS count
       FROM users WHERE tenant_id = $1
       GROUP BY status`,
      [tenantId]
    );

    return {
      totalUsers: parseInt(usersCount.rows[0].count, 10),
      totalRoles: parseInt(rolesCount.rows[0].count, 10),
      activeSessions: parseInt(activeSessionsCount.rows[0].count, 10),
      usersByStatus: statusBreakdown.rows,
    };
  }
}

export default new TenantsService();
