import Joi from 'joi';

/**
 * Validation schema for user registration.
 */
export const registerSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
    }),
  password: Joi.string()
    .min(8)
    .max(128)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters',
      'any.required': 'Password is required',
    }),
  firstName: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required()
    .messages({
      'any.required': 'First name is required',
    }),
  lastName: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required()
    .messages({
      'any.required': 'Last name is required',
    }),
  tenantSlug: Joi.string()
    .trim()
    .lowercase()
    .min(2)
    .max(100)
    .required()
    .messages({
      'any.required': 'Tenant slug is required',
    }),
});

/**
 * Validation schema for login.
 */
export const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
    }),
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Password is required',
    }),
  tenantSlug: Joi.string()
    .trim()
    .lowercase()
    .min(2)
    .max(100)
    .required()
    .messages({
      'any.required': 'Tenant slug is required',
    }),
});

/**
 * Validation schema for token refresh.
 */
export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string()
    .required()
    .messages({
      'any.required': 'Refresh token is required',
    }),
});
