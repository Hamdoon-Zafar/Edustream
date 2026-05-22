// routes/assessments.js
// Handles: Quizzes and Assignments (create, submit, grade)

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const pool = require('../config/db');
const { authMiddleware, instructorOnly } = require('../middlewares/auth');
const { createNotification } = require('./notifications');

// Multer for assignment file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', '..', 'uploads', 'assignments')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB

// -------------------------------------------------------
// POST /api/assessments  - create quiz or assignment
// Body: { course_id, title, type, instructions, due_date, total_marks, questions[] }
// -------------------------------------------------------
router.post('/', authMiddleware, instructorOnly, async (req, res) => {
  const { course_id, title, type, instructions, due_date, total_marks, questions } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Check for duplicate title in the same course
    const duplicate = await client.query(
      'SELECT assessment_id FROM assessments WHERE course_id = $1 AND title = $2',
      [course_id, title]
    );
    if (duplicate.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'An assessment with this name already exists in this course.' });
    }

    const assessResult = await client.query(
      `INSERT INTO assessments (course_id, title, type, instructions, due_date, total_marks)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [course_id, title, type, instructions, due_date || null, total_marks || 100]
    );
    const assessment = assessResult.rows[0];

    // If quiz, also insert questions
    if (type === 'quiz' && questions && questions.length > 0) {
      for (const q of questions) {
        await client.query(
          `INSERT INTO quiz_questions
           (assessment_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [assessment.assessment_id, q.question_text, q.option_a, q.option_b,
           q.option_c, q.option_d, q.correct_option, q.marks || 1]
        );
      }
    }

    await client.query('COMMIT');

    // Notify all enrolled students
    const enrolledResult = await pool.query(
      'SELECT e.student_id, c.title FROM enrollments e JOIN courses c ON e.course_id = c.course_id WHERE e.course_id = $1', 
      [course_id]
    );
    for (const student of enrolledResult.rows) {
      await createNotification(
        student.student_id,
        `📝 New Assessment: "${title}" has been posted in "${student.title}"`,
        'assessment',
        `/courses/${course_id}`
      );
    }

    res.status(201).json({ message: 'Assessment created!', assessment });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err.message);
    res.status(500).json({ error: 'Server error.' });
  } finally {
    client.release();
  }
});

// -------------------------------------------------------
// GET /api/assessments/:id  - get assessment with questions
// -------------------------------------------------------
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const assessResult = await pool.query(
      'SELECT * FROM assessments WHERE assessment_id = $1', [req.params.id]
    );
    if (assessResult.rows.length === 0) return res.status(404).json({ error: 'Not found.' });
    const assessment = assessResult.rows[0];

    let questions = [];
    if (assessment.type === 'quiz') {
      const qResult = await pool.query(
        'SELECT * FROM quiz_questions WHERE assessment_id = $1 ORDER BY question_id',
        [req.params.id]
      );
      // Hide correct answer from students
      questions = qResult.rows.map(q => {
        if (req.user.role_id === 1) {
          const { correct_option, ...safe } = q;
          return safe;
        }
        return q;
      });
    }

    // Check if student already submitted
    const subResult = await pool.query(
      'SELECT * FROM submissions WHERE assessment_id = $1 AND student_id = $2',
      [req.params.id, req.user.user_id]
    );

    res.json({ ...assessment, questions, submission: subResult.rows[0] || null });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// POST /api/assessments/:id/submit  - student submits
// For quiz: body = { answers: [{ question_id, chosen_option }] }
// For assignment: multipart/form-data with file
// -------------------------------------------------------
router.post('/:id/submit', authMiddleware, upload.single('file'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const assessResult = await client.query(
      'SELECT * FROM assessments WHERE assessment_id = $1', [req.params.id]
    );
    if (assessResult.rows.length === 0) throw new Error('Assessment not found.');
    const assessment = assessResult.rows[0];

    // Check duplicate submission
    const existing = await client.query(
      'SELECT submission_id FROM submissions WHERE assessment_id = $1 AND student_id = $2',
      [req.params.id, req.user.user_id]
    );
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'You already submitted this.' });
    }

    let marks_obtained = null;
    const file_url = req.file ? `/uploads/assignments/${req.file.filename}` : null;

    // Auto-grade quiz
    if (assessment.type === 'quiz') {
      const answers = req.body.answers ? JSON.parse(req.body.answers) : [];
      let score = 0;

      const subResult = await client.query(
        'INSERT INTO submissions (assessment_id, student_id, marks_obtained) VALUES ($1,$2,$3) RETURNING submission_id',
        [req.params.id, req.user.user_id, 0]
      );
      const submission_id = subResult.rows[0].submission_id;

      for (const ans of answers) {
        const qResult = await client.query(
          'SELECT correct_option, marks FROM quiz_questions WHERE question_id = $1',
          [ans.question_id]
        );
        if (qResult.rows.length === 0) continue;
        const q = qResult.rows[0];
        const is_correct = String(ans.chosen_option).toUpperCase() === String(q.correct_option).toUpperCase();
        if (is_correct) score += Number(q.marks || 0);
        await client.query(
          'INSERT INTO student_answers (submission_id, question_id, chosen_option, is_correct) VALUES ($1,$2,$3,$4)',
          [submission_id, ans.question_id, ans.chosen_option, is_correct]
        );
      }

      await client.query('UPDATE submissions SET marks_obtained = $1 WHERE submission_id = $2', [score, submission_id]);
      marks_obtained = score;
    } else {
      // Assignment - just save file, marks given by instructor later
      await client.query(
        'INSERT INTO submissions (assessment_id, student_id, file_url) VALUES ($1,$2,$3)',
        [req.params.id, req.user.user_id, file_url]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Submitted successfully!', marks_obtained });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err.message);
    res.status(500).json({ error: err.message || 'Server error.' });
  } finally {
    client.release();
  }
});

// -------------------------------------------------------
// GET /api/assessments/:id/submissions  - instructor views all submissions
// -------------------------------------------------------
router.get('/:id/submissions', authMiddleware, instructorOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, u.username, u.email, a.total_marks, a.title AS assessment_title
       FROM submissions s 
       JOIN users u ON s.student_id = u.user_id
       JOIN assessments a ON s.assessment_id = a.assessment_id
       WHERE s.assessment_id = $1 ORDER BY s.submitted_at DESC`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// PUT /api/assessments/submissions/:sub_id/grade  - instructor grades assignment
// -------------------------------------------------------
router.put('/submissions/:sub_id/grade', authMiddleware, instructorOnly, async (req, res) => {
  const { marks_obtained } = req.body;
  try {
    const result = await pool.query(
      'UPDATE submissions SET marks_obtained = $1 WHERE submission_id = $2 RETURNING *',
      [marks_obtained, req.params.sub_id]
    );
    const submission = result.rows[0];

    // Notify student
    const assessInfo = await pool.query(
      'SELECT title FROM assessments WHERE assessment_id = $1', [submission.assessment_id]
    );
    const title = assessInfo.rows[0]?.title || 'Assessment';
    await createNotification(
      submission.student_id, 
      `Your submission for "${title}" has been graded: ${marks_obtained} marks obtained.`,
      'success',
      submission.assessment_id
    );

    res.json(submission);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
