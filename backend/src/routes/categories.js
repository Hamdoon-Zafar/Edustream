// routes/categories.js
const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware, instructorOnly } = require('../middlewares/auth');

// GET /api/categories
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY category_name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/categories - Create a new category (instructor only)
router.post('/', authMiddleware, instructorOnly, async (req, res) => {
  const { category_name } = req.body;
  if (!category_name) return res.status(400).json({ error: 'Category name is required.' });

  try {
    // Check if exists
    const existing = await pool.query('SELECT * FROM categories WHERE category_name = $1', [category_name]);
    if (existing.rows.length > 0) return res.json(existing.rows[0]);

    const result = await pool.query(
      'INSERT INTO categories (category_name) VALUES ($1) RETURNING *',
      [category_name]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
