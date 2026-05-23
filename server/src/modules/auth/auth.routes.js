import { Router } from 'express';
import { register, login, refresh, logout, getMe } from './auth.controller.js';
import validate from '../../middleware/validate.js';
import authenticateToken from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimiter.js';
import { registerSchema, loginSchema, refreshTokenSchema } from './auth.validation.js';

const router = Router();

/**
 * @route POST /api/v1/auth/register
 * @desc  Create a new user account within a tenant
 */
router.post('/register', authLimiter, validate(registerSchema), register);

/**
 * @route POST /api/v1/auth/login
 * @desc  Authenticate and receive JWT tokens
 */
router.post('/login', authLimiter, validate(loginSchema), login);

/**
 * @route POST /api/v1/auth/refresh
 * @desc  Exchange a valid refresh token for a new token pair
 */
router.post('/refresh', validate(refreshTokenSchema), refresh);

/**
 * @route POST /api/v1/auth/logout
 * @desc  Revoke refresh token and clean up session
 */
router.post('/logout', authenticateToken, logout);

/**
 * @route GET /api/v1/auth/me
 * @desc  Get the current authenticated user's profile
 */
router.get('/me', authenticateToken, getMe);

export default router;
