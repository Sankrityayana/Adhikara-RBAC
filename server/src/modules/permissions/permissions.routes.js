import { Router } from 'express';
import authenticateToken from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import { listPermissions, getMatrix } from './permissions.controller.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * @route GET /api/v1/permissions
 * @desc  List all available permissions
 */
router.get('/', requirePermission('permissions', 'read'), listPermissions);

/**
 * @route GET /api/v1/permissions/matrix
 * @desc  Get role × permission matrix for the tenant
 */
router.get('/matrix', requirePermission('permissions', 'read'), getMatrix);

export default router;
