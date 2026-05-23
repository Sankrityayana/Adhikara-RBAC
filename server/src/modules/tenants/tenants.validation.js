import Joi from 'joi';

/**
 * Validation schema for updating a tenant.
 */
export const updateTenantSchema = Joi.object({
  name: Joi.string().trim().min(2).max(255).optional(),
  domain: Joi.string().trim().max(255).allow(null, '').optional(),
  logoUrl: Joi.string().uri().allow(null, '').optional(),
  plan: Joi.string().valid('free', 'pro', 'enterprise').optional(),
  settings: Joi.object().optional(),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });
