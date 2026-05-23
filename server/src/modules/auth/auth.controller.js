import authService from './auth.service.js';
import { successResponse } from '../../utils/apiResponse.js';

/**
 * @desc    Register a new user
 * @route   POST /api/v1/auth/register
 */
export const register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    return successResponse(res, result, 'User registered successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Login
 * @route   POST /api/v1/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password, tenantSlug } = req.body;
    const ip = req.ip || req.connection?.remoteAddress;
    const userAgent = req.headers['user-agent'] || '';

    const result = await authService.login(email, password, tenantSlug, ip, userAgent);
    return successResponse(res, result, 'Login successful');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Refresh access token
 * @route   POST /api/v1/auth/refresh
 */
export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refreshToken(refreshToken);
    return successResponse(res, result, 'Token refreshed successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Logout (revoke refresh token)
 * @route   POST /api/v1/auth/logout
 */
export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    await authService.logout(req.user.userId, refreshToken);
    return successResponse(res, null, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get current user's profile
 * @route   GET /api/v1/auth/me
 */
export const getMe = async (req, res, next) => {
  try {
    const profile = await authService.getProfile(req.user.userId);
    return successResponse(res, profile, 'Profile retrieved');
  } catch (err) {
    next(err);
  }
};
