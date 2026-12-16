// server/server.js — LinkVault API entry point
// Load server/.env no matter which directory the server is started from
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const connectDB = require('./config/db');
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
  app.listen(PORT, () => {
    console.log(`LinkVault API running on http://localhost:${PORT}`);
  });
};

startServer();
