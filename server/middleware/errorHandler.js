// server/middleware/errorHandler.js — centralized error handling
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode;
  let message;
  let errors;

  // A bad ObjectId that slipped past the route-level check -> 400
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value "${err.value}" for field "${err.path}"`;
  } else if (err.code === 11000) {
    // Duplicate unique key (e.g. category name) -> 409
    statusCode = 409;
    message = `Duplicate value for: ${
      Object.keys(err.keyValue || {}).join(', ') || 'a unique field'
    }`;
  } else if (err.name === 'ValidationError') {
    // Mongoose schema validation -> 400 with per-field messages
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.fromEntries(
      Object.entries(err.errors || {}).map(([field, e]) => [field, e.message])
    );
  } else if (err.type === 'entity.parse.failed') {
    // Malformed JSON in the request body (thrown by express.json)
    statusCode = 400;
    message = 'Request body must be valid JSON';
  } else if (err.statusCode && err.statusCode < 500) {
    // Operational errors raised by the app itself (rate limiters, body-size
    // limit, ...) — they already carry a safe, client-facing message
    statusCode = err.statusCode;
    message = err.message;
  } else {
    // Anything unexpected (driver failures, bugs): reply with a generic
    // message and keep the details in the server log only — never leak
    // stack traces or database internals to the client.
    statusCode = 500;
    message = 'Something went wrong on the server';
  }

  if (statusCode >= 500) {
    console.error('[errorHandler]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};

module.exports = { notFound, errorHandler };
