import { Router } from 'express';
import authenticateToken from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import validate from '../../middleware/validate.js';
import auditLog from '../../middleware/audit.js';
import {
  listRoles, getRole, createRole, updateRole, deleteRole,
  getRoleHierarchy, getRolePermissions, getEffectivePermissions,
  addPermission, removePermission,
} from './roles.controller.js';
import { createRoleSchema, updateRoleSchema, rolePermissionSchema } from './roles.validation.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * @route GET /api/v1/roles/hierarchy
 * @desc  Get the role hierarchy tree — must be before /:id route
 */
router.get('/hierarchy', requirePermission('roles', 'read'), getRoleHierarchy);

/**
 * @route GET /api/v1/roles
 */
router.get('/', requirePermission('roles', 'read'), listRoles);

/**
 * @route GET /api/v1/roles/:id
 */
router.get('/:id', requirePermission('roles', 'read'), getRole);

/**
 * @route POST /api/v1/roles
 */
router.post(
  '/',
  requirePermission('roles', 'create'),
  validate(createRoleSchema),
  auditLog('role.create', 'role'),
  createRole
);

/**
 * @route PUT /api/v1/roles/:id
 */
router.put(
  '/:id',
  requirePermission('roles', 'update'),
  validate(updateRoleSchema),
  auditLog('role.update', 'role'),
  updateRole
);

/**
 * @route DELETE /api/v1/roles/:id
 */
router.delete(
  '/:id',
  requirePermission('roles', 'delete'),
  auditLog('role.delete', 'role'),
  deleteRole
);

/**
 * @route GET /api/v1/roles/:id/permissions
 */
router.get('/:id/permissions', requirePermission('permissions', 'read'), getRolePermissions);

/**
 * @route GET /api/v1/roles/:id/effective-permissions
 */
router.get('/:id/effective-permissions', requirePermission('permissions', 'read'), getEffectivePermissions);

/**
 * @route POST /api/v1/roles/:id/permissions
 */
router.post(
  '/:id/permissions',
  requirePermission('role_permissions', 'create'),
  validate(rolePermissionSchema),
  auditLog('permission.assign', 'role_permission'),
  addPermission
);

/**
 * @route DELETE /api/v1/roles/:id/permissions/:permissionId
 */
router.delete(
  '/:id/permissions/:permissionId',
  requirePermission('role_permissions', 'delete'),
  auditLog('permission.revoke', 'role_permission'),
  removePermission
);

export default router;
