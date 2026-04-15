/**
 * Centralized Error Handling Middleware
 * Formats all errors consistently and returns proper HTTP status codes
 */

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';
  
  // Log error for debugging
  console.error(`[ERROR] ${new Date().toISOString()} - ${message}`, {
    path: req.path,
    method: req.method,
    statusCode,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });

  // Handle MongoDB validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      success: false,
      statusCode: 400,
      data: null,
      message: 'Validation Error',
      errors: messages,
      timestamp: new Date().toISOString()
    });
  }

  // Handle MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({
      success: false,
      statusCode: 409,
      data: null,
      message: `${field} already exists`,
      timestamp: new Date().toISOString()
    });
  }

  // Handle MongoDB cast error
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      statusCode: 400,
      data: null,
      message: 'Invalid ID format',
      timestamp: new Date().toISOString()
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      statusCode: 401,
      data: null,
      message: 'Invalid token',
      timestamp: new Date().toISOString()
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      statusCode: 401,
      data: null,
      message: 'Token expired',
      timestamp: new Date().toISOString()
    });
  }

  // Default error response
  res.status(statusCode).json({
    success: false,
    statusCode,
    data: null,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Async handler wrapper for catching async errors
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  errorHandler,
  asyncHandler
};
