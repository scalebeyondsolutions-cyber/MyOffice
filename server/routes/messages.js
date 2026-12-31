const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');
const { broadcastNotification } = require('../utils/notifications');

const router = express.Router();

// List company messages / announcements
router.get('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT m.id, m.sender_user_id, m.title, m.body, m.is_announcement, m.created_at,
              u.name AS sender_name, r.name AS sender_role
       FROM messages m
       INNER JOIN users u ON u.id = m.sender_user_id
       INNER JOIN roles r ON r.id = u.role_id
       ORDER BY m.id DESC
       LIMIT 100`
    );
    res.json(rows);
  } catch (err) {
    console.error('Messages list error:', err);
    res.status(500).json({ error: 'Failed to load messages' });
  }
});

// Create a company announcement / message (also notifies all active users)
router.post('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const { title, body, is_announcement = 1 } = req.body || {};
    if (!title || !body) {
      return res.status(400).json({ error: 'Title and message body are required' });
    }

    const [result] = await pool.query(
      `INSERT INTO messages (sender_user_id, title, body, is_announcement)
       VALUES (?, ?, ?, ?)`,
      [req.user.id, title.trim(), body.trim(), is_announcement ? 1 : 0]
    );

    if (is_announcement) {
      await broadcastNotification({
        type: 'announcement',
        title: title.trim(),
        message: body.trim(),
        referenceId: result.insertId,
      });
    }

    const [[created]] = await pool.query(
      `SELECT m.id, m.sender_user_id, m.title, m.body, m.is_announcement, m.created_at,
              u.name AS sender_name, r.name AS sender_role
       FROM messages m
       INNER JOIN users u ON u.id = m.sender_user_id
       INNER JOIN roles r ON r.id = u.role_id
       WHERE m.id = ?`,
      [result.insertId]
    );
    res.status(201).json(created);
  } catch (err) {
    console.error('Message create error:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

module.exports = router;
