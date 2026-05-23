import rolesService from './roles.service.js';
import { successResponse } from '../../utils/apiResponse.js';

/**
 * @desc    List all roles for the tenant
 * @route   GET /api/v1/roles
 */
export const listRoles = async (req, res, next) => {
  try {
    const roles = await rolesService.list(req.user.tenantId);
    return successResponse(res, roles, 'Roles retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get role by ID
 * @route   GET /api/v1/roles/:id
 */
export const getRole = async (req, res, next) => {
  try {
    const role = await rolesService.getById(req.user.tenantId, req.params.id);
    return successResponse(res, role, 'Role retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Create a new role
 * @route   POST /api/v1/roles
 */
export const createRole = async (req, res, next) => {
  try {
    const role = await rolesService.create(req.user.tenantId, req.body, req.user.userId);
    res.locals.resourceId = role.id;
    return successResponse(res, role, 'Role created successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update a role
 * @route   PUT /api/v1/roles/:id
 */
export const updateRole = async (req, res, next) => {
  try {
    const role = await rolesService.update(req.user.tenantId, req.params.id, req.body, req.user.userId);
    return successResponse(res, role, 'Role updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a role
 * @route   DELETE /api/v1/roles/:id
 */
export const deleteRole = async (req, res, next) => {
  try {
    await rolesService.remove(req.user.tenantId, req.params.id, req.user.userId);
    return successResponse(res, null, 'Role deleted successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get role hierarchy tree
 * @route   GET /api/v1/roles/hierarchy
 */
export const getRoleHierarchy = async (req, res, next) => {
  try {
    const hierarchy = await rolesService.getHierarchy(req.user.tenantId);
    return successResponse(res, hierarchy, 'Role hierarchy retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get direct permissions of a role
 * @route   GET /api/v1/roles/:id/permissions
 */
export const getRolePermissions = async (req, res, next) => {
  try {
    const permissions = await rolesService.getRolePermissions(req.user.tenantId, req.params.id);
    return successResponse(res, permissions, 'Role permissions retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get effective permissions (direct + inherited)
 * @route   GET /api/v1/roles/:id/effective-permissions
 */
export const getEffectivePermissions = async (req, res, next) => {
  try {
    const perms = await rolesService.getEffectivePermissions(req.user.tenantId, req.params.id);
    return successResponse(res, perms, 'Effective permissions retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Add a permission to a role
 * @route   POST /api/v1/roles/:id/permissions
 */
export const addPermission = async (req, res, next) => {
  try {
    await rolesService.addPermission(
      req.user.tenantId, req.params.id, req.body.permissionId, req.user.userId
    );
    return successResponse(res, null, 'Permission added to role', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Remove a permission from a role
 * @route   DELETE /api/v1/roles/:id/permissions/:permissionId
 */
export const removePermission = async (req, res, next) => {
  try {
    await rolesService.removePermission(
      req.user.tenantId, req.params.id, req.params.permissionId, req.user.userId
    );
    return successResponse(res, null, 'Permission removed from role');
  } catch (err) {
    next(err);
  }
};
