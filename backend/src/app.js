const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const app = express();

// --------------------------------------------------------
// Middleware
// --------------------------------------------------------
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:3000'
  ],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded videos and assignment files as static files
// Since app.js is in src/, the root directory is one level up
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// --------------------------------------------------------
// Routes
// --------------------------------------------------------
app.use('/api/auth', require('./routes/auth'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/lessons', require('./routes/lessons'));
app.use('/api/assessments', require('./routes/assessments'));
app.use('/api/forum', require('./routes/forum'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/notifications', require('./routes/notifications').router);
app.use('/api/analytics', require('./routes/analytics'));

// --------------------------------------------------------
// Health check
// --------------------------------------------------------
app.get('/', (req, res) => {
  res.json({ message: '✅ EduStream API is running!' });
});

module.exports = app;
