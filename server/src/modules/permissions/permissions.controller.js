import permissionsService from './permissions.service.js';
import { successResponse } from '../../utils/apiResponse.js';

/**
 * @desc    List all available permissions
 * @route   GET /api/v1/permissions
 */
export const listPermissions = async (req, res, next) => {
  try {
    const permissions = await permissionsService.list();
    return successResponse(res, permissions, 'Permissions retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get the role × permission matrix for the tenant
 * @route   GET /api/v1/permissions/matrix
 */
export const getMatrix = async (req, res, next) => {
  try {
    const matrix = await permissionsService.getMatrix(req.user.tenantId);
    return successResponse(res, matrix, 'Permission matrix retrieved');
  } catch (err) {
    next(err);
  }
};
