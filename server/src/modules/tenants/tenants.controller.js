import tenantsService from './tenants.service.js';
import { successResponse } from '../../utils/apiResponse.js';

/**
 * @desc    Get current tenant details
 * @route   GET /api/v1/tenants/current
 */
export const getCurrentTenant = async (req, res, next) => {
  try {
    const tenant = await tenantsService.getById(req.user.tenantId);
    return successResponse(res, tenant, 'Tenant retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update current tenant
 * @route   PUT /api/v1/tenants/current
 */
export const updateTenant = async (req, res, next) => {
  try {
    const tenant = await tenantsService.update(req.user.tenantId, req.body, req.user.userId);
    return successResponse(res, tenant, 'Tenant updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get tenant statistics
 * @route   GET /api/v1/tenants/stats
 */
export const getTenantStats = async (req, res, next) => {
  try {
    const stats = await tenantsService.getStats(req.user.tenantId);
    return successResponse(res, stats, 'Tenant stats retrieved');
  } catch (err) {
    next(err);
  }
};
