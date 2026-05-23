import { v4 as uuidv4 } from 'uuid';
import { pool } from '../../config/database.js';
import { hashPassword } from '../../utils/password.js';
import logger from '../../utils/logger.js';

/**
 * Seed the database with realistic demo data.
 *
 * Creates:
 *  - 2 tenants (Acme Corporation, TechStart Inc)
 *  - 22 permissions across 11 resources
 *  - Hierarchical roles per tenant
 *  - Demo users with assigned roles
 *  - 50+ audit log entries
 */
const seed = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // ============================
    // 1. Tenants
    // ============================
    const acmeId = uuidv4();
    const techstartId = uuidv4();

    await client.query(
      `INSERT INTO tenants (id, name, slug, domain, plan, settings)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (slug) DO NOTHING`,
      [acmeId, 'Acme Corporation', 'acme', 'acme.adhikara.dev', 'enterprise',
        JSON.stringify({ maxUsers: 100, features: ['audit', 'sso', 'api'] })]
    );

    await client.query(
      `INSERT INTO tenants (id, name, slug, domain, plan, settings)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (slug) DO NOTHING`,
      [techstartId, 'TechStart Inc', 'techstart', 'techstart.adhikara.dev', 'pro',
        JSON.stringify({ maxUsers: 25, features: ['audit', 'api'] })]
    );

    logger.info('Seeded tenants');

    // ============================
    // 2. Permissions
    // ============================
    const permissionDefs = [
      { resource: 'users', action: 'create', description: 'Create new users' },
      { resource: 'users', action: 'read', description: 'View user details' },
      { resource: 'users', action: 'update', description: 'Update user profiles' },
      { resource: 'users', action: 'delete', description: 'Delete users' },
      { resource: 'roles', action: 'create', description: 'Create new roles' },
      { resource: 'roles', action: 'read', description: 'View roles' },
      { resource: 'roles', action: 'update', description: 'Update role definitions' },
      { resource: 'roles', action: 'delete', description: 'Delete roles' },
      { resource: 'permissions', action: 'read', description: 'View permissions' },
      { resource: 'user_roles', action: 'create', description: 'Assign roles to users' },
      { resource: 'user_roles', action: 'delete', description: 'Revoke roles from users' },
      { resource: 'role_permissions', action: 'create', description: 'Assign permissions to roles' },
      { resource: 'role_permissions', action: 'delete', description: 'Remove permissions from roles' },
      { resource: 'audit', action: 'read', description: 'View audit logs' },
      { resource: 'audit', action: 'export', description: 'Export audit logs' },
      { resource: 'dashboard', action: 'read', description: 'View dashboard' },
      { resource: 'sessions', action: 'read', description: 'View active sessions' },
      { resource: 'sessions', action: 'delete', description: 'Terminate sessions' },
      { resource: 'settings', action: 'read', description: 'View tenant settings' },
      { resource: 'settings', action: 'update', description: 'Update tenant settings' },
      { resource: 'tenants', action: 'read', description: 'View tenant information' },
      { resource: 'tenants', action: 'update', description: 'Update tenant information' },
    ];

    const permissionIds = {};
    for (const p of permissionDefs) {
      const id = uuidv4();
      await client.query(
        `INSERT INTO permissions (id, resource, action, description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (resource, action) DO UPDATE SET description = EXCLUDED.description
         RETURNING id`,
        [id, p.resource, p.action, p.description]
      );
      const key = `${p.resource}:${p.action}`;
      // Fetch actual id in case ON CONFLICT triggered
      const { rows } = await client.query(
        'SELECT id FROM permissions WHERE resource = $1 AND action = $2',
        [p.resource, p.action]
      );
      permissionIds[key] = rows[0].id;
    }

    logger.info(`Seeded ${Object.keys(permissionIds).length} permissions`);

    // ============================
    // 3. Roles (per tenant)
    // ============================
    const allPermKeys = Object.keys(permissionIds);

    const superAdminPermKeys = [...allPermKeys];
    const adminPermKeys = allPermKeys.filter(
      (k) => !k.startsWith('tenants:')
    );
    const managerPermKeys = [
      'users:read', 'users:create', 'users:update',
      'roles:read', 'user_roles:create', 'user_roles:delete',
      'dashboard:read', 'sessions:read', 'permissions:read',
    ];
    const teamLeadPermKeys = [
      'users:read', 'dashboard:read', 'sessions:read', 'permissions:read',
    ];
    const memberPermKeys = [
      'users:read', 'dashboard:read', 'permissions:read',
    ];
    const auditorPermKeys = [
      'audit:read', 'audit:export', 'dashboard:read', 'users:read', 'roles:read', 'permissions:read',
    ];
    const viewerPermKeys = [
      'users:read', 'roles:read', 'permissions:read', 'dashboard:read',
    ];

    /**
     * Create the full role hierarchy for a single tenant and return role IDs.
     */
    const createRolesForTenant = async (tenantId) => {
      const roleIds = {};

      // Super Admin (no parent)
      roleIds.superadmin = uuidv4();
      await client.query(
        `INSERT INTO roles (id, tenant_id, name, display_name, description, parent_role_id, is_system, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (tenant_id, name) DO NOTHING`,
        [roleIds.superadmin, tenantId, 'super_admin', 'Super Admin', 'Full system access', null, true, false]
      );

      // Admin (no parent)
      roleIds.admin = uuidv4();
      await client.query(
        `INSERT INTO roles (id, tenant_id, name, display_name, description, parent_role_id, is_system, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (tenant_id, name) DO NOTHING`,
        [roleIds.admin, tenantId, 'admin', 'Admin', 'Administrative access (except tenant management)', null, true, false]
      );

      // Manager (parent: Admin)
      roleIds.manager = uuidv4();
      await client.query(
        `INSERT INTO roles (id, tenant_id, name, display_name, description, parent_role_id, is_system, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (tenant_id, name) DO NOTHING`,
        [roleIds.manager, tenantId, 'manager', 'Manager', 'User and role management', roleIds.admin, false, false]
      );

      // Team Lead (parent: Manager)
      roleIds.teamlead = uuidv4();
      await client.query(
        `INSERT INTO roles (id, tenant_id, name, display_name, description, parent_role_id, is_system, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (tenant_id, name) DO NOTHING`,
        [roleIds.teamlead, tenantId, 'team_lead', 'Team Lead', 'Team oversight with read access', roleIds.manager, false, false]
      );

      // Member (parent: Team Lead)
      roleIds.member = uuidv4();
      await client.query(
        `INSERT INTO roles (id, tenant_id, name, display_name, description, parent_role_id, is_system, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (tenant_id, name) DO NOTHING`,
        [roleIds.member, tenantId, 'member', 'Member', 'Basic member access', roleIds.teamlead, false, false]
      );

      // Auditor (no parent — special role)
      roleIds.auditor = uuidv4();
      await client.query(
        `INSERT INTO roles (id, tenant_id, name, display_name, description, parent_role_id, is_system, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (tenant_id, name) DO NOTHING`,
        [roleIds.auditor, tenantId, 'auditor', 'Auditor', 'Audit and compliance access', null, true, false]
      );

      // Viewer (default role)
      roleIds.viewer = uuidv4();
      await client.query(
        `INSERT INTO roles (id, tenant_id, name, display_name, description, parent_role_id, is_system, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (tenant_id, name) DO NOTHING`,
        [roleIds.viewer, tenantId, 'viewer', 'Viewer', 'Read-only access', null, false, true]
      );

      // ---- Assign permissions to roles ----
      const rolePermMap = {
        superadmin: superAdminPermKeys,
        admin: adminPermKeys,
        manager: managerPermKeys,
        teamlead: teamLeadPermKeys,
        member: memberPermKeys,
        auditor: auditorPermKeys,
        viewer: viewerPermKeys,
      };

      for (const [roleName, permKeys] of Object.entries(rolePermMap)) {
        for (const permKey of permKeys) {
          const permId = permissionIds[permKey];
          if (!permId) continue;
          await client.query(
            `INSERT INTO role_permissions (role_id, permission_id)
             VALUES ($1, $2)
             ON CONFLICT DO NOTHING`,
            [roleIds[roleName], permId]
          );
        }
      }

      return roleIds;
    };

    const acmeRoles = await createRolesForTenant(acmeId);
    const techstartRoles = await createRolesForTenant(techstartId);

    logger.info('Seeded roles and role-permission mappings');

    // ============================
    // 4. Users
    // ============================
    const passwordHash = await hashPassword('Adhikara@2025');

    // --- Acme users ---
    const acmeUsers = [
      { id: uuidv4(), email: 'superadmin@acme.adhikara.dev', firstName: 'Sarah', lastName: 'Chen', role: 'superadmin' },
      { id: uuidv4(), email: 'admin@acme.adhikara.dev', firstName: 'James', lastName: 'Wilson', role: 'admin' },
      { id: uuidv4(), email: 'manager@acme.adhikara.dev', firstName: 'Emily', lastName: 'Rodriguez', role: 'manager' },
      { id: uuidv4(), email: 'auditor@acme.adhikara.dev', firstName: 'Michael', lastName: 'Thompson', role: 'auditor' },
      { id: uuidv4(), email: 'viewer@acme.adhikara.dev', firstName: 'Alice', lastName: 'Johnson', role: 'viewer' },
    ];

    for (const u of acmeUsers) {
      await client.query(
        `INSERT INTO users (id, tenant_id, email, password_hash, first_name, last_name, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         ON CONFLICT (tenant_id, email) DO NOTHING`,
        [u.id, acmeId, u.email, passwordHash, u.firstName, u.lastName]
      );
      await client.query(
        `INSERT INTO user_roles (user_id, role_id, assigned_by)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [u.id, acmeRoles[u.role], u.id]
      );
    }

    // --- TechStart users ---
    const techUsers = [
      { id: uuidv4(), email: 'admin@techstart.adhikara.dev', firstName: 'David', lastName: 'Park', role: 'admin' },
      { id: uuidv4(), email: 'developer@techstart.adhikara.dev', firstName: 'Lisa', lastName: 'Wang', role: 'member' },
    ];

    for (const u of techUsers) {
      await client.query(
        `INSERT INTO users (id, tenant_id, email, password_hash, first_name, last_name, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         ON CONFLICT (tenant_id, email) DO NOTHING`,
        [u.id, techstartId, u.email, passwordHash, u.firstName, u.lastName]
      );
      await client.query(
        `INSERT INTO user_roles (user_id, role_id, assigned_by)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [u.id, techstartRoles[u.role], u.id]
      );
    }

    logger.info('Seeded users');

    // ============================
    // 5. Audit Logs (50+ entries)
    // ============================
    const auditActions = [
      { action: 'user.login', resourceType: 'auth', status: 'success' },
      { action: 'user.login', resourceType: 'auth', status: 'failure' },
      { action: 'user.logout', resourceType: 'auth', status: 'success' },
      { action: 'user.register', resourceType: 'user', status: 'success' },
      { action: 'user.create', resourceType: 'user', status: 'success' },
      { action: 'user.update', resourceType: 'user', status: 'success' },
      { action: 'user.delete', resourceType: 'user', status: 'success' },
      { action: 'user.status_change', resourceType: 'user', status: 'success' },
      { action: 'role.create', resourceType: 'role', status: 'success' },
      { action: 'role.update', resourceType: 'role', status: 'success' },
      { action: 'role.delete', resourceType: 'role', status: 'failure' },
      { action: 'role.assign', resourceType: 'user_role', status: 'success' },
      { action: 'role.revoke', resourceType: 'user_role', status: 'success' },
      { action: 'permission.assign', resourceType: 'role_permission', status: 'success' },
      { action: 'permission.revoke', resourceType: 'role_permission', status: 'success' },
      { action: 'settings.update', resourceType: 'settings', status: 'success' },
      { action: 'session.delete', resourceType: 'session', status: 'success' },
      { action: 'token.refresh', resourceType: 'auth', status: 'success' },
      { action: 'password.change', resourceType: 'user', status: 'success' },
      { action: 'audit.export', resourceType: 'audit', status: 'success' },
    ];

    const ips = ['192.168.1.10', '10.0.0.5', '172.16.0.1', '192.168.1.25', '10.0.0.100'];
    const agents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
    ];

    const allUsers = [...acmeUsers, ...techUsers];
    let auditCount = 0;

    // Generate audit entries for the past 30 days
    for (let dayOffset = 30; dayOffset >= 0; dayOffset--) {
      const entriesPerDay = dayOffset === 0 ? 5 : Math.floor(Math.random() * 3) + 1;

      for (let j = 0; j < entriesPerDay; j++) {
        const auditEntry = auditActions[Math.floor(Math.random() * auditActions.length)];
        const user = allUsers[Math.floor(Math.random() * allUsers.length)];
        const tenantId = acmeUsers.includes(user) ? acmeId : techstartId;
        const ip = ips[Math.floor(Math.random() * ips.length)];
        const agent = agents[Math.floor(Math.random() * agents.length)];

        const timestamp = new Date();
        timestamp.setDate(timestamp.getDate() - dayOffset);
        timestamp.setHours(Math.floor(Math.random() * 14) + 8); // 8 AM – 10 PM
        timestamp.setMinutes(Math.floor(Math.random() * 60));

        const details = {
          method: auditEntry.action.includes('login') || auditEntry.action.includes('register') ? 'POST' : 'PUT',
          path: `/api/v1/${auditEntry.resourceType}`,
          statusCode: auditEntry.status === 'success' ? 200 : 403,
        };

        await client.query(
          `INSERT INTO audit_logs (tenant_id, actor_id, action, resource_type, resource_id, details, ip_address, user_agent, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [tenantId, user.id, auditEntry.action, auditEntry.resourceType, user.id,
            JSON.stringify(details), ip, agent, auditEntry.status, timestamp.toISOString()]
        );
        auditCount++;
      }
    }

    logger.info(`Seeded ${auditCount} audit log entries`);

    // ============================
    // 6. Sessions (current active sessions)
    // ============================
    for (const u of acmeUsers.slice(0, 3)) {
      await client.query(
        `INSERT INTO sessions (user_id, tenant_id, ip_address, user_agent)
         VALUES ($1, $2, $3, $4)`,
        [u.id, acmeId, '192.168.1.10', agents[0]]
      );
    }
    await client.query(
      `INSERT INTO sessions (user_id, tenant_id, ip_address, user_agent)
       VALUES ($1, $2, $3, $4)`,
      [techUsers[0].id, techstartId, '10.0.0.5', agents[1]]
    );

    logger.info('Seeded sessions');

    await client.query('COMMIT');
    logger.info('Database seeding completed successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Seeding failed — rolled back', { error: err.message, stack: err.stack });
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
};

// Run when executed directly: node src/db/seeds/seed.js
seed()
  .then(() => {
    logger.info('Seed process complete');
    process.exit(0);
  })
  .catch((err) => {
    logger.error('Seed process failed', { error: err.message });
    process.exit(1);
  });

export default seed;
