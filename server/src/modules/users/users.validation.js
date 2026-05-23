import Joi from 'joi';

/**
 * Validation schema for creating a user.
 */
export const createUserSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({ 'any.required': 'Email is required' }),
  password: Joi.string()
    .min(8)
    .max(128)
    .required()
    .messages({ 'any.required': 'Password is required' }),
  firstName: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required()
    .messages({ 'any.required': 'First name is required' }),
  lastName: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required()
    .messages({ 'any.required': 'Last name is required' }),
  status: Joi.string()
    .valid('active', 'suspended', 'pending')
    .default('active'),
  roleId: Joi.string()
    .uuid()
    .optional(),
});

/**
 * Validation schema for updating a user.
 */
export const updateUserSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(100).optional(),
  lastName: Joi.string().trim().min(1).max(100).optional(),
  avatarUrl: Joi.string().uri().allow(null, '').optional(),
  status: Joi.string().valid('active', 'suspended', 'pending').optional(),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });

/**
 * Validation schema for assigning a role to a user.
 */
export const assignRoleSchema = Joi.object({
  roleId: Joi.string()
    .uuid()
    .required()
    .messages({ 'any.required': 'Role ID is required' }),
});

/**
 * Validation schema for updating user status.
 */
export const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid('active', 'suspended', 'pending')
    .required()
    .messages({ 'any.required': 'Status is required' }),
});
