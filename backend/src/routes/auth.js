// routes/auth.js
// Handles: Register, Login, Get current user profile

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const pool = require('../config/db');
const { authMiddleware } = require('../middlewares/auth');
require('dotenv').config();

// Multer for profile picture uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', '..', 'uploads', 'profiles')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'profile-' + unique + path.extname(file.originalname));
  }
});
const upload = multer({ 
  storage, 
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images are allowed!'), false);
  }
});

// -------------------------------------------------------
// POST /api/auth/register
// Body: { username, email, password, role }  role = 'student' or 'instructor'
// -------------------------------------------------------
router.post('/register', async (req, res) => {
  const { username, email, password, role } = req.body;

  if (!username || !email || !password || !role) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  try {
    // Get role_id from role name
    const roleResult = await pool.query(
      'SELECT role_id FROM roles WHERE role_name = $1', [role]
    );
    if (roleResult.rows.length === 0) {
      return res.status(400).json({ error: 'Role must be "student" or "instructor".' });
    }
    const role_id = roleResult.rows[0].role_id;

    // Check if email already exists
    const existing = await pool.query('SELECT user_id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    // Check if any other user already has this exact password (Feature 2)
    const allUsers = await pool.query('SELECT password_hash FROM users');
    for (const u of allUsers.rows) {
      const isMatch = await bcrypt.compare(password, u.password_hash);
      if (isMatch) {
        return res.status(400).json({ error: 'This password is already taken by another user. Choose a unique password.' });
      }
    }

    // Hash the password
    const password_hash = await bcrypt.hash(password, 10);

    // Insert user
    const result = await pool.query(
      `INSERT INTO users (role_id, username, email, password_hash)
       VALUES ($1, $2, $3, $4) RETURNING user_id, username, email, role_id`,
      [role_id, username, email, password_hash]
    );

    // If instructor, create their channel automatically
    if (role_id === 2) {
      await pool.query(
        `INSERT INTO channels (instructor_id, channel_name, description)
         VALUES ($1, $2, $3)`,
        [result.rows[0].user_id, `${username}'s Channel`, 'Welcome to my channel!']
      );
    }

    res.status(201).json({ message: 'Account created successfully! Please log in.' });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

// -------------------------------------------------------
// POST /api/auth/login
// Body: { email, password }
// -------------------------------------------------------
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const result = await pool.query(
      `SELECT u.*, r.role_name FROM users u
       JOIN roles r ON u.role_id = r.role_id
       WHERE u.email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password.', showResetOption: true, email });
    }

    // Create JWT token (expires in 7 days)
    const token = jwt.sign(
      { user_id: user.user_id, role_id: user.role_id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        user_id:  user.user_id,
        username: user.username,
        email:    user.email,
        role:     user.role_name,
        role_id:  user.role_id,
        bio:      user.bio,
      }
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

// -------------------------------------------------------
// GET /api/auth/me  (get currently logged-in user)
// -------------------------------------------------------
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.user_id, u.username, u.email, u.bio, u.created_at, r.role_name as role, u.role_id
       FROM users u JOIN roles r ON u.role_id = r.role_id
       WHERE u.user_id = $1`,
      [req.user.user_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// PUT /api/auth/profile  (update bio)
// -------------------------------------------------------
router.put('/profile', authMiddleware, async (req, res) => {
  const { bio } = req.body;
  try {
    const result = await pool.query(
      `UPDATE users SET bio = COALESCE($1, bio)
       WHERE user_id = $2 RETURNING user_id, username, email, bio`,
      [bio, req.user.user_id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// DELETE /api/auth/profile  (Delete user account)
// -------------------------------------------------------
router.delete('/profile', authMiddleware, async (req, res) => {
  try {
    // Delete the user. Because of ON DELETE CASCADE in schema.sql, 
    // this will automatically delete their courses, enrollments, etc.
    await pool.query('DELETE FROM users WHERE user_id = $1', [req.user.user_id]);
    res.json({ message: 'Account deleted successfully.' });
  } catch (err) {
    console.error('Delete account error:', err.message);
    res.status(500).json({ error: 'Server error while deleting account.' });
  }
});

// -------------------------------------------------------
// POST /api/auth/reset-on-failure
// -------------------------------------------------------
router.post('/reset-on-failure', async (req, res) => {
  const { email, new_password } = req.body;
  if (!email || !new_password) {
    return res.status(400).json({ error: 'Email and new password are required.' });
  }
  try {
    // Check if any other user already has this exact password (Feature 2)
    const allUsers = await pool.query('SELECT password_hash FROM users');
    for (const u of allUsers.rows) {
      const isMatch = await bcrypt.compare(new_password, u.password_hash);
      if (isMatch) {
        return res.status(400).json({ error: 'This password is already taken by another user. Choose a unique password.' });
      }
    }

    const password_hash = await bcrypt.hash(new_password, 10);
    const result = await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING user_id', [password_hash, email]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Email not found.' });
    }
    res.json({ message: 'Password updated successfully! Please log in with your new password.' });
  } catch (err) {
    console.error('Password reset error:', err.message);
    res.status(500).json({ error: 'Server error during password reset.' });
  }
});

module.exports = router;
