import usersService from './users.service.js';
import { successResponse, paginatedResponse } from '../../utils/apiResponse.js';

/**
 * @desc    List users (with filters and pagination)
 * @route   GET /api/v1/users
 */
export const listUsers = async (req, res, next) => {
  try {
    const { search, status, roleId, page, limit } = req.query;
    const { users, total } = await usersService.list(
      req.user.tenantId,
      { search, status, roleId },
      { page, limit }
    );
    return paginatedResponse(res, users, parseInt(page, 10) || 1, parseInt(limit, 10) || 20, total);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get user by ID
 * @route   GET /api/v1/users/:id
 */
export const getUser = async (req, res, next) => {
  try {
    const user = await usersService.getById(req.user.tenantId, req.params.id);
    return successResponse(res, user, 'User retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Create a new user
 * @route   POST /api/v1/users
 */
export const createUser = async (req, res, next) => {
  try {
    const user = await usersService.create(req.user.tenantId, req.body, req.user.userId);
    res.locals.resourceId = user.id;
    return successResponse(res, user, 'User created successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update a user
 * @route   PUT /api/v1/users/:id
 */
export const updateUser = async (req, res, next) => {
  try {
    const user = await usersService.update(req.user.tenantId, req.params.id, req.body, req.user.userId);
    return successResponse(res, user, 'User updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a user
 * @route   DELETE /api/v1/users/:id
 */
export const deleteUser = async (req, res, next) => {
  try {
    await usersService.remove(req.user.tenantId, req.params.id, req.user.userId);
    return successResponse(res, null, 'User deleted successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update user status
 * @route   PATCH /api/v1/users/:id/status
 */
export const updateUserStatus = async (req, res, next) => {
  try {
    const user = await usersService.updateStatus(
      req.user.tenantId, req.params.id, req.body.status, req.user.userId
    );
    return successResponse(res, user, 'User status updated');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Assign a role to a user
 * @route   POST /api/v1/users/:id/roles
 */
export const assignRole = async (req, res, next) => {
  try {
    await usersService.assignRole(req.user.tenantId, req.params.id, req.body.roleId, req.user.userId);
    return successResponse(res, null, 'Role assigned successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Revoke a role from a user
 * @route   DELETE /api/v1/users/:id/roles/:roleId
 */
export const revokeRole = async (req, res, next) => {
  try {
    await usersService.revokeRole(req.user.tenantId, req.params.id, req.params.roleId, req.user.userId);
    return successResponse(res, null, 'Role revoked successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get roles assigned to a user
 * @route   GET /api/v1/users/:id/roles
 */
export const getUserRoles = async (req, res, next) => {
  try {
    const roles = await usersService.getUserRoles(req.user.tenantId, req.params.id);
    return successResponse(res, roles, 'User roles retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get active sessions for a user
 * @route   GET /api/v1/users/:id/sessions
 */
export const getUserSessions = async (req, res, next) => {
  try {
    const sessions = await usersService.getUserSessions(req.user.tenantId, req.params.id);
    return successResponse(res, sessions, 'User sessions retrieved');
  } catch (err) {
    next(err);
  }
};
