import { query } from '../../config/database.js';
import AppError from '../../utils/AppError.js';

/**
 * Audit logs service — tenant-scoped read and analytics.
 */
class AuditService {
  /**
   * List audit logs with filtering and pagination.
   *
   * @param {string} tenantId
   * @param {object} filters     - { action, actorId, resourceType, dateFrom, dateTo, status }
   * @param {object} pagination  - { page, limit }
   * @returns {Promise<{ logs: object[], total: number }>}
   */
  async list(tenantId, filters = {}, pagination = {}) {
    const { action, actorId, resourceType, dateFrom, dateTo, status } = filters;
    const page = Math.max(1, parseInt(pagination.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 20));
    const offset = (page - 1) * limit;

    let whereClauses = ['al.tenant_id = $1'];
    const params = [tenantId];
    let paramIdx = 2;

    if (action) {
      whereClauses.push(`al.action = $${paramIdx}`);
      params.push(action);
      paramIdx++;
    }
    if (actorId) {
      whereClauses.push(`al.actor_id = $${paramIdx}`);
      params.push(actorId);
      paramIdx++;
    }
    if (resourceType) {
      whereClauses.push(`al.resource_type = $${paramIdx}`);
      params.push(resourceType);
      paramIdx++;
    }
    if (dateFrom) {
      whereClauses.push(`al.created_at >= $${paramIdx}`);
      params.push(dateFrom);
      paramIdx++;
    }
    if (dateTo) {
      whereClauses.push(`al.created_at <= $${paramIdx}`);
      params.push(dateTo);
      paramIdx++;
    }
    if (status) {
      whereClauses.push(`al.status = $${paramIdx}`);
      params.push(status);
      paramIdx++;
    }

    const whereSQL = whereClauses.join(' AND ');

    // Count
    const countResult = await query(
      `SELECT COUNT(*) FROM audit_logs al WHERE ${whereSQL}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    // Fetch with actor details
    const logsResult = await query(
      `SELECT al.id, al.action, al.resource_type, al.resource_id,
              al.details, al.ip_address, al.user_agent, al.status, al.created_at,
              u.email AS actor_email,
              u.first_name AS actor_first_name,
              u.last_name AS actor_last_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_id
       WHERE ${whereSQL}
       ORDER BY al.created_at DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, limit, offset]
    );

    return { logs: logsResult.rows, total };
  }

  /**
   * Get a single audit log entry.
   *
   * @param {string} tenantId
   * @param {string} logId
   * @returns {Promise<object>}
   */
  async getById(tenantId, logId) {
    const result = await query(
      `SELECT al.id, al.action, al.resource_type, al.resource_id,
              al.details, al.ip_address, al.user_agent, al.status, al.created_at,
              u.id AS actor_id, u.email AS actor_email,
              u.first_name AS actor_first_name, u.last_name AS actor_last_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_id
       WHERE al.id = $1 AND al.tenant_id = $2`,
      [logId, tenantId]
    );

    if (result.rows.length === 0) {
      throw AppError.notFound('Audit log entry');
    }

    return result.rows[0];
  }

  /**
   * Get audit log statistics for a tenant.
   *
   * @param {string} tenantId
   * @returns {Promise<object>}
   */
  async getStats(tenantId) {
    const [totalResult, actionBreakdown, statusBreakdown, dailyCounts] = await Promise.all([
      query('SELECT COUNT(*) FROM audit_logs WHERE tenant_id = $1', [tenantId]),

      query(
        `SELECT action, COUNT(*) AS count
         FROM audit_logs WHERE tenant_id = $1
         GROUP BY action ORDER BY count DESC LIMIT 10`,
        [tenantId]
      ),

      query(
        `SELECT status, COUNT(*) AS count
         FROM audit_logs WHERE tenant_id = $1
         GROUP BY status`,
        [tenantId]
      ),

      query(
        `SELECT DATE(created_at) AS date, COUNT(*) AS count
         FROM audit_logs WHERE tenant_id = $1 AND created_at >= NOW() - INTERVAL '30 days'
         GROUP BY DATE(created_at) ORDER BY date DESC`,
        [tenantId]
      ),
    ]);

    return {
      total: parseInt(totalResult.rows[0].count, 10),
      byAction: actionBreakdown.rows,
      byStatus: statusBreakdown.rows,
      dailyCounts: dailyCounts.rows,
    };
  }

  /**
   * Export audit logs as JSON (could be extended to CSV).
   *
   * @param {string} tenantId
   * @param {object} filters  - Same as list() filters
   * @param {string} format   - 'json' (default)
   * @returns {Promise<object[]>}
   */
  async export(tenantId, filters = {}, format = 'json') {
    const { action, actorId, resourceType, dateFrom, dateTo, status } = filters;

    let whereClauses = ['al.tenant_id = $1'];
    const params = [tenantId];
    let paramIdx = 2;

    if (action) {
      whereClauses.push(`al.action = $${paramIdx}`);
      params.push(action);
      paramIdx++;
    }
    if (actorId) {
      whereClauses.push(`al.actor_id = $${paramIdx}`);
      params.push(actorId);
      paramIdx++;
    }
    if (resourceType) {
      whereClauses.push(`al.resource_type = $${paramIdx}`);
      params.push(resourceType);
      paramIdx++;
    }
    if (dateFrom) {
      whereClauses.push(`al.created_at >= $${paramIdx}`);
      params.push(dateFrom);
      paramIdx++;
    }
    if (dateTo) {
      whereClauses.push(`al.created_at <= $${paramIdx}`);
      params.push(dateTo);
      paramIdx++;
    }
    if (status) {
      whereClauses.push(`al.status = $${paramIdx}`);
      params.push(status);
      paramIdx++;
    }

    const whereSQL = whereClauses.join(' AND ');

    const result = await query(
      `SELECT al.id, al.action, al.resource_type, al.resource_id,
              al.details, al.ip_address, al.user_agent, al.status, al.created_at,
              u.email AS actor_email, u.first_name AS actor_first_name, u.last_name AS actor_last_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_id
       WHERE ${whereSQL}
       ORDER BY al.created_at DESC
       LIMIT 10000`,
      params
    );

    // For CSV support, convert rows here in the future
    return result.rows;
  }
}

export default new AuditService();
