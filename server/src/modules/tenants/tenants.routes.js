import { Router } from 'express';
import authenticateToken from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import validate from '../../middleware/validate.js';
import auditLog from '../../middleware/audit.js';
import { getCurrentTenant, updateTenant, getTenantStats } from './tenants.controller.js';
import { updateTenantSchema } from './tenants.validation.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * @route GET /api/v1/tenants/current
 * @desc  Get the current (authenticated) tenant's details
 */
router.get('/current', requirePermission('tenants', 'read'), getCurrentTenant);

/**
 * @route PUT /api/v1/tenants/current
 * @desc  Update the current tenant
 */
router.put(
  '/current',
  requirePermission('tenants', 'update'),
  validate(updateTenantSchema),
  auditLog('tenant.update', 'tenant'),
  updateTenant
);

/**
 * @route GET /api/v1/tenants/stats
 * @desc  Get tenant statistics
 */
router.get('/stats', requirePermission('tenants', 'read'), getTenantStats);

export default router;
