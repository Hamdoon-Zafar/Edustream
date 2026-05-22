// routes/lessons.js
// Handles: Add lessons, get lesson, update progress

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const pool = require('../config/db');
const { authMiddleware, instructorOnly } = require('../middlewares/auth');
const { createNotification } = require('./notifications');

// Multer config - saves videos to /uploads/videos/
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', '..', 'uploads', 'videos')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['.mp4', '.webm', '.mov', '.avi'];
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed.'));
    }
  }
});

// -------------------------------------------------------
// POST /api/lessons  - add a lesson to a course (instructor)
// -------------------------------------------------------
router.post('/', authMiddleware, instructorOnly, upload.single('video'), async (req, res) => {
  const { course_id, lesson_title, order_index, duration_sec } = req.body;
  const video_url = req.file ? `/uploads/videos/${req.file.filename}` : req.body.video_url;

  try {
    const result = await pool.query(
      `INSERT INTO lessons (course_id, lesson_title, video_url, order_index, duration_sec)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [course_id, lesson_title, video_url, order_index || 1, duration_sec || null]
    );
    const lesson = result.rows[0];

    // Notify all enrolled students
    const enrolledStudents = await pool.query(
      `SELECT e.student_id, c.title 
       FROM enrollments e 
       JOIN courses c ON e.course_id = c.course_id 
       WHERE e.course_id = $1`, 
      [course_id]
    );

    for (const student of enrolledStudents.rows) {
      await createNotification(
        student.student_id,
        `📹 A new lesson has been added to "${student.title}": ${lesson_title}`,
        'lesson',
        `/courses/${course_id}`
      );
    }

    res.status(201).json(lesson);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// PUT /api/lessons/:id  - edit a lesson
// -------------------------------------------------------
router.put('/:id', authMiddleware, instructorOnly, async (req, res) => {
  const { lesson_title, order_index } = req.body;
  try {
    const result = await pool.query(
      `UPDATE lessons SET lesson_title = COALESCE($1, lesson_title),
       order_index = COALESCE($2, order_index) WHERE lesson_id = $3 RETURNING *`,
      [lesson_title, order_index, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// DELETE /api/lessons/:id
// -------------------------------------------------------
router.delete('/:id', authMiddleware, instructorOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM lessons WHERE lesson_id = $1', [req.params.id]);
    res.json({ message: 'Lesson deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// POST /api/lessons/:id/progress  - update watch progress
// Body: { watch_percent, is_completed }
// -------------------------------------------------------
router.post('/:id/progress', authMiddleware, async (req, res) => {
  const { watch_percent, is_completed } = req.body;
  try {
    await pool.query(
      `INSERT INTO progress_logs (student_id, lesson_id, watch_percent, is_completed, last_watched_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (student_id, lesson_id)
       DO UPDATE SET watch_percent = $3, is_completed = $4, last_watched_at = NOW()`,
      [req.user.user_id, req.params.id, watch_percent || 0, is_completed || false]
    );
    res.json({ message: 'Progress saved.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// GET /api/lessons/:id/progress  - get my progress for a lesson
// -------------------------------------------------------
router.get('/:id/progress', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM progress_logs WHERE student_id = $1 AND lesson_id = $2',
      [req.user.user_id, req.params.id]
    );
    res.json(result.rows[0] || { watch_percent: 0, is_completed: false });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
