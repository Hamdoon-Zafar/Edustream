// middleware/auth.js
// This runs before protected routes to check if the user is logged in

const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'edustream_super_secret_key_change_this_in_production';

// Verify any logged-in user
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: 'Access denied. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { user_id, role_id, username }
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token. Please log in again.' });
  }
}

// Only allow instructors
function instructorOnly(req, res, next) {
  if (req.user.role_id !== 2) {
    return res.status(403).json({ error: 'Only instructors can do this.' });
  }
  next();
}

// Only allow students
function studentOnly(req, res, next) {
  if (req.user.role_id !== 1) {
    return res.status(403).json({ error: 'Only students can do this.' });
  }
  next();
}

module.exports = { authMiddleware, instructorOnly, studentOnly };
