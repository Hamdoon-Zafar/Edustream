// routes/forum.js
// Handles: Community threads, replies, votes

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware } = require('../middlewares/auth');
const { createNotification } = require('./notifications');

// -------------------------------------------------------
// GET /api/forum  - get all threads (optionally by course)
// -------------------------------------------------------
router.get('/', async (req, res) => {
  const { course_id } = req.query;
  try {
    let query = `
      SELECT ft.*, u.username,
             COUNT(DISTINCT tr.reply_id) AS reply_count,
             COALESCE((SELECT COUNT(*) FROM post_votes WHERE thread_id = ft.thread_id AND vote_type = 'upvote'), 0) AS upvotes,
             COALESCE((SELECT COUNT(*) FROM post_votes WHERE thread_id = ft.thread_id AND vote_type = 'downvote'), 0) AS downvotes,
             c.title AS course_title
      FROM forum_threads ft
      JOIN users u ON ft.author_id = u.user_id
      LEFT JOIN thread_replies tr ON ft.thread_id = tr.thread_id
      LEFT JOIN courses c ON ft.course_id = c.course_id
    `;
    const params = [];
    if (course_id) {
      params.push(course_id);
      query += ` WHERE ft.course_id = $1`;
    }
    query += ' GROUP BY ft.thread_id, u.username, c.title ORDER BY ft.created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// GET /api/forum/:id  - get one thread with all replies
// -------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    const threadResult = await pool.query(
      `SELECT ft.*, u.username,
              c.title AS course_title,
              COALESCE((SELECT COUNT(*) FROM post_votes WHERE thread_id = ft.thread_id AND vote_type = 'upvote'), 0) AS upvotes,
              COALESCE((SELECT COUNT(*) FROM post_votes WHERE thread_id = ft.thread_id AND vote_type = 'downvote'), 0) AS downvotes
       FROM forum_threads ft
       JOIN users u ON ft.author_id = u.user_id
       LEFT JOIN courses c ON ft.course_id = c.course_id
       WHERE ft.thread_id = $1`,
      [req.params.id]
    );
    if (threadResult.rows.length === 0) return res.status(404).json({ error: 'Thread not found.' });

    const repliesResult = await pool.query(
      `SELECT tr.*, u.username
       FROM thread_replies tr
       JOIN users u ON tr.author_id = u.user_id
       WHERE tr.thread_id = $1
       ORDER BY tr.created_at ASC`,
      [req.params.id]
    );

    res.json({ ...threadResult.rows[0], replies: repliesResult.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// POST /api/forum  - create a thread
// -------------------------------------------------------
router.post('/', authMiddleware, async (req, res) => {
  const { title, body, tag_type, course_id } = req.body;
  if (!title || !body) return res.status(400).json({ error: 'Title and body are required.' });
  try {
    const result = await pool.query(
      `INSERT INTO forum_threads (author_id, title, body, tag_type, course_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.user.user_id, title, body, tag_type || 'discussion', course_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// POST /api/forum/:id/reply  - add a reply to a thread
// -------------------------------------------------------
router.post('/:id/reply', authMiddleware, async (req, res) => {
  const { body, parent_reply_id } = req.body;
  if (!body) return res.status(400).json({ error: 'Reply body is required.' });
  try {
    const result = await pool.query(
      `INSERT INTO thread_replies (thread_id, author_id, body, parent_reply_id)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [req.params.id, req.user.user_id, body, parent_reply_id || null]
    );
    const reply = result.rows[0];
    
    // Notify the thread author (if they aren't the one replying)
    const threadData = await pool.query('SELECT author_id, title FROM forum_threads WHERE thread_id = $1', [req.params.id]);
    if (threadData.rows.length > 0 && threadData.rows[0].author_id !== req.user.user_id) {
      await createNotification(
        threadData.rows[0].author_id,
        `💬 Someone replied to your thread: "${threadData.rows[0].title.slice(0, 30)}..."`,
        'discussion',
        `/community/${req.params.id}`
      );
    }

    // Attach username
    const user = await pool.query('SELECT username FROM users WHERE user_id = $1', [req.user.user_id]);
    res.status(201).json({ ...reply, ...user.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// POST /api/forum/:id/vote  - upvote or downvote (toggle / take back support)
// -------------------------------------------------------
router.post('/:id/vote', authMiddleware, async (req, res) => {
  const { vote_type } = req.body; // 'upvote' or 'downvote'
  try {
    // Check if user already voted
    const existing = await pool.query(
      'SELECT vote_type FROM post_votes WHERE thread_id = $1 AND user_id = $2',
      [req.params.id, req.user.user_id]
    );

    if (existing.rows.length > 0) {
      const currentVote = existing.rows[0].vote_type;
      if (currentVote === vote_type) {
        // User clicked the same button again -> Delete / Remove vote
        await pool.query(
          'DELETE FROM post_votes WHERE thread_id = $1 AND user_id = $2',
          [req.params.id, req.user.user_id]
        );
        return res.json({ message: 'Vote removed.', action: 'removed' });
      } else {
        // User clicked the opposite button -> Update vote
        await pool.query(
          'UPDATE post_votes SET vote_type = $1 WHERE thread_id = $2 AND user_id = $3',
          [vote_type, req.params.id, req.user.user_id]
        );
        return res.json({ message: 'Vote updated.', action: 'updated' });
      }
    } else {
      // New vote -> Insert
      await pool.query(
        'INSERT INTO post_votes (thread_id, user_id, vote_type) VALUES ($1, $2, $3)',
        [req.params.id, req.user.user_id, vote_type]
      );
      return res.json({ message: 'Vote recorded.', action: 'added' });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// PUT /api/forum/replies/:id/accept  - mark reply as accepted answer
// -------------------------------------------------------
router.put('/replies/:id/accept', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'UPDATE thread_replies SET is_accepted = TRUE WHERE reply_id = $1',
      [req.params.id]
    );
    res.json({ message: 'Reply marked as accepted answer.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// DELETE /api/forum/:id  - delete a thread (own only)
// -------------------------------------------------------
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM forum_threads WHERE thread_id = $1 AND author_id = $2',
      [req.params.id, req.user.user_id]
    );
    res.json({ message: 'Thread deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// -------------------------------------------------------
// DELETE /api/forum/replies/:id  - delete a reply (own only)
// -------------------------------------------------------
router.delete('/replies/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM thread_replies WHERE reply_id = $1 AND author_id = $2 RETURNING *',
      [req.params.id, req.user.user_id]
    );
    
    if (result.rows.length === 0) {
      return res.status(403).json({ error: 'Unauthorized or reply not found.' });
    }
    
    res.json({ message: 'Reply deleted.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
