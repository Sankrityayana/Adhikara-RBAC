import auditService from './audit.service.js';
import { successResponse, paginatedResponse } from '../../utils/apiResponse.js';

/**
 * @desc    List audit logs (with filters and pagination)
 * @route   GET /api/v1/audit
 */
export const listAuditLogs = async (req, res, next) => {
  try {
    const { action, actorId, resourceType, dateFrom, dateTo, status, page, limit } = req.query;
    const { logs, total } = await auditService.list(
      req.user.tenantId,
      { action, actorId, resourceType, dateFrom, dateTo, status },
      { page, limit }
    );
    return paginatedResponse(res, logs, parseInt(page, 10) || 1, parseInt(limit, 10) || 20, total);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get a single audit log entry
 * @route   GET /api/v1/audit/:id
 */
export const getAuditLog = async (req, res, next) => {
  try {
    const log = await auditService.getById(req.user.tenantId, req.params.id);
    return successResponse(res, log, 'Audit log entry retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get audit log statistics
 * @route   GET /api/v1/audit/stats
 */
export const getAuditStats = async (req, res, next) => {
  try {
    const stats = await auditService.getStats(req.user.tenantId);
    return successResponse(res, stats, 'Audit stats retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Export audit logs
 * @route   GET /api/v1/audit/export
 */
export const exportAuditLogs = async (req, res, next) => {
  try {
    const { action, actorId, resourceType, dateFrom, dateTo, status, format } = req.query;
    const logs = await auditService.export(
      req.user.tenantId,
      { action, actorId, resourceType, dateFrom, dateTo, status },
      format || 'json'
    );
    return successResponse(res, logs, `Exported ${logs.length} audit log entries`);
  } catch (err) {
    next(err);
  }
};
