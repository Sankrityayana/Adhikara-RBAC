import dashboardService from './dashboard.service.js';
import { successResponse } from '../../utils/apiResponse.js';

/**
 * @desc    Get dashboard overview statistics
 * @route   GET /api/v1/dashboard/stats
 */
export const getStats = async (req, res, next) => {
  try {
    const stats = await dashboardService.getStats(req.user.tenantId);
    return successResponse(res, stats, 'Dashboard stats retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get recent activity
 * @route   GET /api/v1/dashboard/activity
 */
export const getActivity = async (req, res, next) => {
  try {
    const limit = req.query.limit || 10;
    const activity = await dashboardService.getActivity(req.user.tenantId, limit);
    return successResponse(res, activity, 'Recent activity retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get login trends for the past N days
 * @route   GET /api/v1/dashboard/login-trends
 */
export const getLoginTrends = async (req, res, next) => {
  try {
    const days = req.query.days || 30;
    const trends = await dashboardService.getLoginTrends(req.user.tenantId, days);
    return successResponse(res, trends, 'Login trends retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get recent security events (failed actions)
 * @route   GET /api/v1/dashboard/security-events
 */
export const getSecurityEvents = async (req, res, next) => {
  try {
    const events = await dashboardService.getSecurityEvents(req.user.tenantId);
    return successResponse(res, events, 'Security events retrieved');
  } catch (err) {
    next(err);
  }
};
