// server/server.js — LinkVault API entry point
// Load server/.env no matter which directory the server is started from
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimiter');
const bookmarkRoutes = require('./routes/bookmarkRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// --- Global middleware ---------------------------------------------------
app.use(helmet()); // secure HTTP headers

app.use(
  cors({
    // Allowed origins come from CLIENT_URL (comma separated list)
    origin: (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  })
);

app.use(express.json({ limit: '10kb' })); // parse JSON request bodies

// Basic per-IP request budget for the whole API (see middleware/rateLimiter.js)
app.use('/api', apiLimiter);

// --- Routes ----------------------------------------------------------------
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'LinkVault API is running' });
});

app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/categories', categoryRoutes);

// --- 404 + centralized error handling ---------------------------------------
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`LinkVault API running on http://localhost:${PORT}`);
  });

  // Friendly startup errors instead of a raw stack trace
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use. Change PORT in server/.env or stop the other process.`
      );
    } else {
      console.error(`Could not start the API server: ${error.message}`);
    }
    process.exit(1);
  });

  // Graceful shutdown (Ctrl+C / SIGTERM): stop accepting new requests, let
  // in-flight responses finish, then close the MongoDB connection.
  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n${signal} received — shutting down…`);
    server.close(async () => {
      await mongoose.connection.close();
      console.log('HTTP server and MongoDB connection closed.');
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 10_000).unref(); // failsafe for hanging sockets
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();
