// routes/courses.js
// Handles: Browse courses, get course details, create/edit course, enroll

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware, instructorOnly } = require('../middlewares/auth');
const { createNotification } = require('./notifications');

// -------------------------------------------------------
// GET /api/courses  - browse all published courses
// Query params: ?category_id=1 or ?search=javascript
// -------------------------------------------------------
router.get('/', async (req, res) => {
  const { category_id, search } = req.query;
  try {
    let query = `
      SELECT c.*, cat.category_name,
             u.username AS instructor_name,
             ch.channel_name,
             COUNT(DISTINCT e.enrollment_id) AS student_count,
             COUNT(DISTINCT l.lesson_id) AS lesson_count
      FROM courses c
      JOIN channels ch ON c.channel_id = ch.channel_id
      JOIN users u ON ch.instructor_id = u.user_id
      LEFT JOIN categories cat ON c.category_id = cat.category_id
      LEFT JOIN enrollments e ON c.course_id = e.course_id
      LEFT JOIN lessons l ON c.course_id = l.course_id
      WHERE c.is_published = TRUE
    `;
    const params = [];

    if (category_id) {
      params.push(category_id);
      query += ` AND c.category_id = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (c.title ILIKE $${params.length} OR c.description ILIKE $${params.length})`;
    }

    query += ' GROUP BY c.course_id, cat.category_name, u.username, ch.channel_name ORDER BY c.created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// GET /api/courses/:id  - get one course with lessons
// -------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    const courseResult = await pool.query(
      `SELECT c.*, cat.category_name,
              u.username AS instructor_name, u.user_id AS instructor_id,
              u.bio AS instructor_bio,
              ch.channel_name, ch.channel_id,
              (SELECT COUNT(*) FROM enrollments WHERE course_id = c.course_id) AS student_count
       FROM courses c
       JOIN channels ch ON c.channel_id = ch.channel_id
       JOIN users u ON ch.instructor_id = u.user_id
       LEFT JOIN categories cat ON c.category_id = cat.category_id
       WHERE c.course_id = $1`,
      [req.params.id]
    );
    if (courseResult.rows.length === 0) return res.status(404).json({ error: 'Course not found.' });

    const lessonsResult = await pool.query(
      'SELECT * FROM lessons WHERE course_id = $1 ORDER BY order_index',
      [req.params.id]
    );

    const assessmentsResult = await pool.query(
      'SELECT assessment_id, title, type, due_date, total_marks FROM assessments WHERE course_id = $1 ORDER BY created_at',
      [req.params.id]
    );

    res.json({
      ...courseResult.rows[0],
      lessons: lessonsResult.rows,
      assessments: assessmentsResult.rows,
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// POST /api/courses  - create a course (instructor only)
// -------------------------------------------------------
router.post('/', authMiddleware, instructorOnly, async (req, res) => {
  const { title, description, category_id, thumbnail_url } = req.body;
  try {
    // Get instructor's channel
    const channelResult = await pool.query(
      'SELECT channel_id FROM channels WHERE instructor_id = $1',
      [req.user.user_id]
    );
    if (channelResult.rows.length === 0) return res.status(404).json({ error: 'No channel found.' });
    const channel_id = channelResult.rows[0].channel_id;

    const result = await pool.query(
      `INSERT INTO courses (channel_id, category_id, title, description, thumbnail_url)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [channel_id, category_id || null, title, description, thumbnail_url || null]
    );
    const course = result.rows[0];

    // Notify all students about the new course (Background/Safety wrapped)
    pool.query("SELECT user_id FROM users WHERE role_id = 1").then(allStudents => {
      allStudents.rows.forEach(student => {
        createNotification(
          student.user_id,
          `🌟 New Course Alert: "${title}" is now available!`,
          'course',
          `/courses/${course.course_id}`
        ).catch(e => console.error("Notif failed", e));
      });
    }).catch(err => console.error("Failed to fetch students for notif", err));

    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// PUT /api/courses/:id  - update a course
// -------------------------------------------------------
router.put('/:id', authMiddleware, instructorOnly, async (req, res) => {
  const { title, description, category_id, thumbnail_url, is_published } = req.body;
  try {
    const result = await pool.query(
      `UPDATE courses SET
         title = COALESCE($1, title),
         description = COALESCE($2, description),
         category_id = COALESCE($3, category_id),
         thumbnail_url = COALESCE($4, thumbnail_url),
         is_published = COALESCE($5, is_published)
       WHERE course_id = $6 RETURNING *`,
      [title, description, category_id, thumbnail_url, is_published, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// DELETE /api/courses/:id
// -------------------------------------------------------
router.delete('/:id', authMiddleware, instructorOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM courses WHERE course_id = $1', [req.params.id]);
    res.json({ message: 'Course deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// GET /api/courses/:id/enroll  - check enrollment status
// -------------------------------------------------------
router.get('/:id/enroll', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM enrollments WHERE student_id = $1 AND course_id = $2',
      [req.user.user_id, req.params.id]
    );
    res.json({ enrolled: result.rows.length > 0 });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// POST /api/courses/:id/enroll  - enroll in a course
// -------------------------------------------------------
router.post('/:id/enroll', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'INSERT INTO enrollments (student_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.user.user_id, req.params.id]
    );
    res.json({ message: 'Enrolled successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// GET /api/courses/my/enrolled  - student's enrolled courses
// -------------------------------------------------------
router.get('/my/enrolled', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, scp.progress_percent, scp.completed_lessons, scp.total_lessons,
              u.username AS instructor_name, ch.channel_name
       FROM enrollments e
       JOIN courses c ON e.course_id = c.course_id
       JOIN channels ch ON c.channel_id = ch.channel_id
       JOIN users u ON ch.instructor_id = u.user_id
       LEFT JOIN student_course_progress scp ON scp.course_id = c.course_id AND scp.student_id = e.student_id
       WHERE e.student_id = $1
       ORDER BY e.enrolled_at DESC`,
      [req.user.user_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// GET /api/courses/my/created  - instructor's courses
// -------------------------------------------------------
router.get('/my/created', authMiddleware, instructorOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, COUNT(DISTINCT e.enrollment_id) AS student_count,
              COUNT(DISTINCT l.lesson_id) AS lesson_count
       FROM courses c
       LEFT JOIN enrollments e ON c.course_id = e.course_id
       LEFT JOIN lessons l ON c.course_id = l.course_id
       WHERE c.channel_id IN (SELECT channel_id FROM channels WHERE instructor_id = $1)
       GROUP BY c.course_id ORDER BY c.created_at DESC`,
      [req.user.user_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
