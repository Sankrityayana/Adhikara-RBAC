/**
 * Standardized API response helpers.
 * Every controller should use these to guarantee a uniform JSON shape:
 *   { success: boolean, data?, message?, error?, meta? }
 */

/**
 * Send a success response.
 *
 * @param {import('express').Response} res
 * @param {any}    data       - Payload
 * @param {string} message    - Human-readable message
 * @param {number} statusCode - HTTP status (default 200)
 */
export const successResponse = (res, data = null, message = 'Success', statusCode = 200) => {
  const body = { success: true, message };
  if (data !== null && data !== undefined) {
    body.data = data;
  }
  return res.status(statusCode).json(body);
};

/**
 * Send an error response.
 *
 * @param {import('express').Response} res
 * @param {string} message    - Human-readable error message
 * @param {number} statusCode - HTTP status (default 500)
 * @param {any[]}  errors     - Optional array of detailed sub-errors
 */
export const errorResponse = (res, message = 'An error occurred', statusCode = 500, errors = []) => {
  const body = { success: false, error: message };
  if (errors.length > 0) {
    body.errors = errors;
  }
  return res.status(statusCode).json(body);
};

/**
 * Send a paginated success response.
 *
 * @param {import('express').Response} res
 * @param {any[]}  data  - Array of items for the current page
 * @param {number} page  - Current page number (1-based)
 * @param {number} limit - Items per page
 * @param {number} total - Total number of items across all pages
 */
export const paginatedResponse = (res, data, page, limit, total) => {
  const totalPages = Math.ceil(total / limit);

  return res.status(200).json({
    success: true,
    data,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
};
