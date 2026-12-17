// server/middleware/rateLimiter.js — basic abuse protection
// Uses express-rate-limit: each client IP gets a fixed budget per time window.
// Responses follow the API's { success, message } convention and include the
// standard RateLimit-* headers (draft-7) so clients can see the budget.
const rateLimit = require('express-rate-limit');

// Every /api request: 300 per 15 minutes — generous for normal app usage.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this address — please slow down and try again shortly.',
  },
});

// Mutating endpoints (POST/PUT/PATCH/DELETE): burst protection, 60 per minute.
// Sustained throughput stays capped by the global limiter above; this one only
// bites when a client fires concentrated write bursts.
const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many write requests — please wait a moment before trying again.',
  },
});

module.exports = { apiLimiter, writeLimiter };
