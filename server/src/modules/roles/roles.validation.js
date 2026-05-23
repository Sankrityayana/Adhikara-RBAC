import Joi from 'joi';

/**
 * Validation schema for creating a role.
 */
export const createRoleSchema = Joi.object({
  name: Joi.string()
    .trim()
    .lowercase()
    .min(2)
    .max(100)
    .pattern(/^[a-z0-9_]+$/)
    .required()
    .messages({
      'string.pattern.base': 'Role name must contain only lowercase letters, digits, and underscores',
      'any.required': 'Role name is required',
    }),
  displayName: Joi.string()
    .trim()
    .min(2)
    .max(255)
    .required()
    .messages({ 'any.required': 'Display name is required' }),
  description: Joi.string()
    .trim()
    .max(1000)
    .allow('')
    .optional(),
  parentRoleId: Joi.string()
    .uuid()
    .allow(null)
    .optional(),
  isDefault: Joi.boolean()
    .default(false),
});

/**
 * Validation schema for updating a role.
 */
export const updateRoleSchema = Joi.object({
  displayName: Joi.string().trim().min(2).max(255).optional(),
  description: Joi.string().trim().max(1000).allow('').optional(),
  parentRoleId: Joi.string().uuid().allow(null).optional(),
  isDefault: Joi.boolean().optional(),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });

/**
 * Validation schema for adding/removing a permission from a role.
 */
export const rolePermissionSchema = Joi.object({
  permissionId: Joi.string()
    .uuid()
    .required()
    .messages({ 'any.required': 'Permission ID is required' }),
});
