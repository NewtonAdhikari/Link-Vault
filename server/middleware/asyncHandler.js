// server/middleware/asyncHandler.js
// Wraps async route handlers so rejected promises reach the centralized
// error handler instead of crashing the process (Express 4 does not catch
// async errors by itself).
module.exports = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
