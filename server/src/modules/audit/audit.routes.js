import { Router } from 'express';
import authenticateToken from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import { listAuditLogs, getAuditLog, getAuditStats, exportAuditLogs } from './audit.controller.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * @route GET /api/v1/audit/stats
 * @desc  Get audit log statistics — must be before /:id
 */
router.get('/stats', requirePermission('audit', 'read'), getAuditStats);

/**
 * @route GET /api/v1/audit/export
 * @desc  Export audit logs — must be before /:id
 */
router.get('/export', requirePermission('audit', 'export'), exportAuditLogs);

/**
 * @route GET /api/v1/audit
 */
router.get('/', requirePermission('audit', 'read'), listAuditLogs);

/**
 * @route GET /api/v1/audit/:id
 */
router.get('/:id', requirePermission('audit', 'read'), getAuditLog);

export default router;
