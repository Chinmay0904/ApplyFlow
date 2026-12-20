import { isProduction, isTest } from '../config/env.js';

/**
 * Central error handler. Every error becomes a consistent JSON response.
 * Stack traces are never sent in production.
 */
export function errorMiddleware(error, req, res, _next) {
  let statusCode = 500;
  let message = 'Something went wrong on the server';
  let details = error.details;

  if (error.name === 'AppError' || error.isOperational) {
    statusCode = error.statusCode || 500;
    message = error.message;
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier supplied';
  } else if (error.name === 'ValidationError' && error.errors) {
    statusCode = 400;
    const errors = Object.entries(error.errors).map(([field, err]) => ({
      field,
      message: err.message,
    }));
    message = errors[0]?.message || 'Invalid application data';
    details = errors;
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with these details already exists';
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session is invalid or expired. Please log in again.';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body contains invalid JSON';
  } else if (error.name === 'MongooseServerSelectionError' || error.name === 'MongoNetworkError') {
    statusCode = 503;
    message = 'Database is not available. Please try again later.';
  }

  if (statusCode >= 500 && !isTest) {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, error);
  }

  const body = { success: false, message };
  if (details) body.errors = details;
  if (!isProduction && statusCode >= 500) {
    body.stack = error.stack;
  }

  res.status(statusCode).json(body);
}
