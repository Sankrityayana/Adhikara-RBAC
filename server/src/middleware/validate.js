import AppError from '../utils/AppError.js';

/**
 * Factory middleware — validates req.body against a Joi schema.
 *
 * Usage:
 *   router.post('/users', validate(createUserSchema), createUser);
 *
 * @param {import('joi').ObjectSchema} schema - Joi validation schema
 * @returns {import('express').RequestHandler}
 */
const validate = (schema) => {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,   // Collect ALL errors, not just the first
      stripUnknown: true,  // Remove fields not defined in the schema
      errors: {
        wrap: { label: false }, // Don't wrap field names in quotes
      },
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.context?.key || d.path?.join('.'),
        message: d.message,
      }));

      return next(AppError.badRequest('Validation error', details));
    }

    // Replace req.body with the validated / sanitized value
    req.body = value;
    next();
  };
};

export default validate;
