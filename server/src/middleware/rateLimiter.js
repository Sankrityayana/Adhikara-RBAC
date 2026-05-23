import rateLimit from 'express-rate-limit';
import config from '../config/env.js';

/**
 * Default rate limiter — applied to all API routes.
 * Configurable via RATE_LIMIT_WINDOW_MS and RATE_LIMIT_MAX env vars.
 */
export const defaultLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,  // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false,   // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    error: 'Too many requests — please try again later',
  },
});

/**
 * Strict rate limiter for authentication endpoints.
 * 5 requests per 15-minute window to mitigate brute-force attacks.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many authentication attempts — please try again in 15 minutes',
  },
  // Use email + IP as the key so different users on the same IP aren't penalized
  keyGenerator: (req) => {
    return `${req.ip}-${req.body?.email || 'unknown'}`;
  },
});
