import { Router } from 'express';
import authenticateToken from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import { getStats, getActivity, getLoginTrends, getSecurityEvents } from './dashboard.controller.js';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * @route GET /api/v1/dashboard/stats
 * @desc  Get dashboard overview statistics
 */
router.get('/stats', requirePermission('dashboard', 'read'), getStats);

/**
 * @route GET /api/v1/dashboard/activity
 * @desc  Get recent activity feed
 */
router.get('/activity', requirePermission('dashboard', 'read'), getActivity);

/**
 * @route GET /api/v1/dashboard/login-trends
 * @desc  Get daily login counts for trending chart
 */
router.get('/login-trends', requirePermission('dashboard', 'read'), getLoginTrends);

/**
 * @route GET /api/v1/dashboard/security-events
 * @desc  Get recent failed/security events
 */
router.get('/security-events', requirePermission('dashboard', 'read'), getSecurityEvents);

export default router;
