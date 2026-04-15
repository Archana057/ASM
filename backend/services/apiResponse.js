/**
 * Standardized API Response Format
 * All API responses follow this structure for consistency
 */
class ApiResponse {
  constructor(statusCode, data, message = "Success", meta = {}) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.data = data;
    this.message = message;
    this.timestamp = new Date().toISOString();
    this.meta = meta; // For pagination, counts, etc.
  }
}

/**
 * Success Response
 */
const successResponse = (res, data, message = "Success", statusCode = 200, meta = {}) => {
  const response = new ApiResponse(statusCode, data, message, meta);
  return res.status(statusCode).json(response);
};

/**
 * Error Response
 */
const errorResponse = (res, message = "Error", statusCode = 400, data = null, meta = {}) => {
  const response = new ApiResponse(statusCode, data, message, meta);
  return res.status(statusCode).json(response);
};

/**
 * Paginated Response
 */
const paginatedResponse = (res, data, totalCount, page, limit, message = "Success", statusCode = 200) => {
  const response = new ApiResponse(
    statusCode,
    data,
    message,
    {
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNextPage: page < Math.ceil(totalCount / limit),
        hasPrevPage: page > 1
      }
    }
  );
  return res.status(statusCode).json(response);
};

module.exports = {
  ApiResponse,
  successResponse,
  errorResponse,
  paginatedResponse
};
