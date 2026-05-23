import { query } from '../../config/database.js';

/**
 * Dashboard service — aggregated statistics for the tenant dashboard.
 */
class DashboardService {
  /**
   * Get overview statistics for the tenant.
   *
   * @param {string} tenantId
   * @returns {Promise<object>}
   */
  async getStats(tenantId) {
    const [
      totalUsersResult,
      activeUsersResult,
      totalRolesResult,
      totalPermsResult,
      recentLoginsResult,
      securityEventsResult,
    ] = await Promise.all([
      query('SELECT COUNT(*) FROM users WHERE tenant_id = $1', [tenantId]),

      query(
        `SELECT COUNT(*) FROM users WHERE tenant_id = $1 AND status = 'active'`,
        [tenantId]
      ),

      query('SELECT COUNT(*) FROM roles WHERE tenant_id = $1', [tenantId]),

      query('SELECT COUNT(*) FROM permissions'),

      query(
        `SELECT COUNT(*) FROM audit_logs
         WHERE tenant_id = $1 AND action = 'user.login' AND status = 'success'
           AND created_at >= NOW() - INTERVAL '24 hours'`,
        [tenantId]
      ),

      query(
        `SELECT COUNT(*) FROM audit_logs
         WHERE tenant_id = $1 AND status = 'failure'
           AND created_at >= NOW() - INTERVAL '24 hours'`,
        [tenantId]
      ),
    ]);

    return {
      totalUsers: parseInt(totalUsersResult.rows[0].count, 10),
      activeUsers: parseInt(activeUsersResult.rows[0].count, 10),
      totalRoles: parseInt(totalRolesResult.rows[0].count, 10),
      totalPermissions: parseInt(totalPermsResult.rows[0].count, 10),
      recentLogins: parseInt(recentLoginsResult.rows[0].count, 10),
      securityEvents: parseInt(securityEventsResult.rows[0].count, 10),
    };
  }

  /**
   * Get recent activity (audit log entries).
   *
   * @param {string} tenantId
   * @param {number} limit    - Number of entries to return (default 10)
   * @returns {Promise<object[]>}
   */
  async getActivity(tenantId, limit = 10) {
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

    const result = await query(
      `SELECT al.id, al.action, al.resource_type, al.resource_id,
              al.status, al.created_at, al.ip_address,
              u.email AS actor_email,
              u.first_name AS actor_first_name,
              u.last_name AS actor_last_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_id
       WHERE al.tenant_id = $1
       ORDER BY al.created_at DESC
       LIMIT $2`,
      [tenantId, safeLimit]
    );

    return result.rows;
  }

  /**
   * Get daily login counts for trending chart.
   *
   * @param {string} tenantId
   * @param {number} days     - Number of days to look back (default 30)
   * @returns {Promise<object[]>} Array of { date, count }
   */
  async getLoginTrends(tenantId, days = 30) {
    const safeDays = Math.min(90, Math.max(1, parseInt(days, 10) || 30));

    const result = await query(
      `SELECT DATE(created_at) AS date, COUNT(*) AS count
       FROM audit_logs
       WHERE tenant_id = $1
         AND action = 'user.login'
         AND status = 'success'
         AND created_at >= NOW() - MAKE_INTERVAL(days => $2)
       GROUP BY DATE(created_at)
       ORDER BY date ASC`,
      [tenantId, safeDays]
    );

    return result.rows;
  }

  /**
   * Get recent security events (failed logins, suspicious activity).
   *
   * @param {string} tenantId
   * @returns {Promise<object[]>}
   */
  async getSecurityEvents(tenantId) {
    const result = await query(
      `SELECT al.id, al.action, al.resource_type, al.status, al.created_at,
              al.ip_address, al.details,
              u.email AS actor_email,
              u.first_name AS actor_first_name,
              u.last_name AS actor_last_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_id
       WHERE al.tenant_id = $1 AND al.status = 'failure'
       ORDER BY al.created_at DESC
       LIMIT 20`,
      [tenantId]
    );

    return result.rows;
  }
}

export default new DashboardService();
