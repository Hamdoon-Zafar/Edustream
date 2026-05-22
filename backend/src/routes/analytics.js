const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware, instructorOnly } = require('../middlewares/auth');

// GET /api/analytics/instructor - Get stats for instructor dashboard
router.get('/instructor', authMiddleware, instructorOnly, async (req, res) => {
  try {
    const instructorId = req.user.user_id;

    // 1. Total Students & Courses
    const statsResult = await pool.query(
      `SELECT 
        COUNT(DISTINCT e.student_id) as total_students,
        COUNT(DISTINCT c.course_id) as total_courses
       FROM courses c
       JOIN channels ch ON c.channel_id = ch.channel_id
       LEFT JOIN enrollments e ON c.course_id = e.course_id
       WHERE ch.instructor_id = $1`,
      [instructorId]
    );

    // 2. Average Progress
    const progressResult = await pool.query(
      `SELECT AVG(progress_percent) as avg_completion
       FROM student_course_progress scp
       JOIN courses c ON scp.course_id = c.course_id
       JOIN channels ch ON c.channel_id = ch.channel_id
       WHERE ch.instructor_id = $1`,
      [instructorId]
    );

    // 3. Enrollments over last 30 days (for a simple line chart)
    const trendsResult = await pool.query(
      `SELECT 
        DATE(e.enrolled_at) as date,
        COUNT(*) as count
       FROM enrollments e
       JOIN courses c ON e.course_id = c.course_id
       JOIN channels ch ON c.channel_id = ch.channel_id
       WHERE ch.instructor_id = $1 AND e.enrolled_at > CURRENT_DATE - INTERVAL '30 days'
       GROUP BY DATE(e.enrolled_at)
       ORDER BY DATE(e.enrolled_at) ASC`,
      [instructorId]
    );

    res.json({
      summary: {
        totalStudents: parseInt(statsResult.rows[0].total_students) || 0,
        totalCourses: parseInt(statsResult.rows[0].total_courses) || 0,
        avgCompletion: parseFloat(progressResult.rows[0].avg_completion) || 0
      },
      trends: trendsResult.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
