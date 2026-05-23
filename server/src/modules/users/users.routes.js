import { Router } from 'express';
import authenticateToken from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import validate from '../../middleware/validate.js';
import auditLog from '../../middleware/audit.js';
import {
  listUsers, getUser, createUser, updateUser, deleteUser,
  updateUserStatus, assignRole, revokeRole, getUserRoles, getUserSessions,
} from './users.controller.js';
import {
  createUserSchema, updateUserSchema, assignRoleSchema, updateStatusSchema,
} from './users.validation.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * @route GET /api/v1/users
 */
router.get('/', requirePermission('users', 'read'), listUsers);

/**
 * @route GET /api/v1/users/:id
 */
router.get('/:id', requirePermission('users', 'read'), getUser);

/**
 * @route POST /api/v1/users
 */
router.post(
  '/',
  requirePermission('users', 'create'),
  validate(createUserSchema),
  auditLog('user.create', 'user'),
  createUser
);

/**
 * @route PUT /api/v1/users/:id
 */
router.put(
  '/:id',
  requirePermission('users', 'update'),
  validate(updateUserSchema),
  auditLog('user.update', 'user'),
  updateUser
);

/**
 * @route DELETE /api/v1/users/:id
 */
router.delete(
  '/:id',
  requirePermission('users', 'delete'),
  auditLog('user.delete', 'user'),
  deleteUser
);

/**
 * @route PATCH /api/v1/users/:id/status
 */
router.patch(
  '/:id/status',
  requirePermission('users', 'update'),
  validate(updateStatusSchema),
  auditLog('user.status_change', 'user'),
  updateUserStatus
);

/**
 * @route GET /api/v1/users/:id/roles
 */
router.get('/:id/roles', requirePermission('users', 'read'), getUserRoles);

/**
 * @route POST /api/v1/users/:id/roles
 */
router.post(
  '/:id/roles',
  requirePermission('user_roles', 'create'),
  validate(assignRoleSchema),
  auditLog('role.assign', 'user_role'),
  assignRole
);

/**
 * @route DELETE /api/v1/users/:id/roles/:roleId
 */
router.delete(
  '/:id/roles/:roleId',
  requirePermission('user_roles', 'delete'),
  auditLog('role.revoke', 'user_role'),
  revokeRole
);

/**
 * @route GET /api/v1/users/:id/sessions
 */
router.get('/:id/sessions', requirePermission('sessions', 'read'), getUserSessions);

export default router;
