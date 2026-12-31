const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');
const { createNotification, broadcastNotification } = require('../utils/notifications');

const router = express.Router();

// Get all staff contacts with latest message preview and unread count
router.get('/contacts', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const myId = req.user.id;

    const [users] = await pool.query(
      `SELECT u.id AS user_id, u.name, u.email, u.profile_image,
              r.name AS role_name,
              e.emp_id, e.department, e.designation
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN employees e ON e.user_id = u.id
       WHERE u.is_active = 1 AND u.id != ?
       ORDER BY u.name ASC`,
      [myId]
    );

    // Fetch all direct messages involving current user
    const [directMsgs] = await pool.query(
      `SELECT id, sender_user_id, recipient_user_id, body, is_read, created_at
       FROM messages
       WHERE is_announcement = 0
         AND (sender_user_id = ? OR recipient_user_id = ?)
       ORDER BY id DESC`,
      [myId, myId]
    );

    const lastMsgMap = new Map();
    const unreadMap = new Map();

    for (const m of directMsgs) {
      const peerId = m.sender_user_id === myId ? m.recipient_user_id : m.sender_user_id;
      if (!peerId) continue;
      if (!lastMsgMap.has(peerId)) {
        lastMsgMap.set(peerId, m);
      }
      if (m.recipient_user_id === myId && !m.is_read) {
        unreadMap.set(peerId, (unreadMap.get(peerId) || 0) + 1);
      }
    }

    const contacts = users.map((u) => {
      const last = lastMsgMap.get(u.user_id);
      return {
        ...u,
        last_message: last ? last.body : null,
        last_message_time: last ? last.created_at : null,
        last_sender_id: last ? last.sender_user_id : null,
        last_message_id: last ? last.id : 0,
        unread_count: unreadMap.get(u.user_id) || 0,
      };
    });

    // Sort contacts with recent chats first, then alphabetically
    contacts.sort((a, b) => {
      if (a.last_message_id && b.last_message_id) return b.last_message_id - a.last_message_id;
      if (a.last_message_id) return -1;
      if (b.last_message_id) return 1;
      return a.name.localeCompare(b.name);
    });

    res.json(contacts);
  } catch (err) {
    console.error('Messages contacts error:', err);
    res.status(500).json({ error: 'Failed to load staff contacts' });
  }
});

// Get 1-on-1 conversation with a staff member and mark incoming as read
router.get('/conversation/:userId', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const myId = req.user.id;
    const peerId = Number(req.params.userId);
    if (!peerId) {
      return res.status(400).json({ error: 'Invalid user id' });
    }

    await pool.query(
      `UPDATE messages
       SET is_read = 1
       WHERE is_announcement = 0 AND sender_user_id = ? AND recipient_user_id = ? AND is_read = 0`,
      [peerId, myId]
    );

    const [rows] = await pool.query(
      `SELECT m.id, m.sender_user_id, m.recipient_user_id, m.body, m.is_read, m.created_at,
              u.name AS sender_name
       FROM messages m
       INNER JOIN users u ON u.id = m.sender_user_id
       WHERE m.is_announcement = 0
         AND (
           (m.sender_user_id = ? AND m.recipient_user_id = ?)
           OR
           (m.sender_user_id = ? AND m.recipient_user_id = ?)
         )
       ORDER BY m.id ASC
       LIMIT 200`,
      [myId, peerId, peerId, myId]
    );

    res.json(rows);
  } catch (err) {
    console.error('Conversation load error:', err);
    res.status(500).json({ error: 'Failed to load conversation' });
  }
});

// Send a direct chat message to a staff member
router.post('/send', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const myId = req.user.id;
    const { recipient_user_id, body } = req.body || {};

    if (!recipient_user_id || !body || !String(body).trim()) {
      return res.status(400).json({ error: 'Recipient and message text are required' });
    }

    const peerId = Number(recipient_user_id);
    const cleanBody = String(body).trim();

    const [result] = await pool.query(
      `INSERT INTO messages (sender_user_id, recipient_user_id, title, body, is_announcement, is_read)
       VALUES (?, ?, 'Chat', ?, 0, 0)`,
      [myId, peerId, cleanBody]
    );

    await createNotification({
      userId: peerId,
      type: 'chat_message',
      title: `Message from ${req.user.name || 'Staff'}`,
      message: cleanBody.length > 120 ? `${cleanBody.slice(0, 120)}...` : cleanBody,
      referenceId: result.insertId,
    });

    const [[created]] = await pool.query(
      `SELECT m.id, m.sender_user_id, m.recipient_user_id, m.body, m.is_read, m.created_at,
              u.name AS sender_name
       FROM messages m
       INNER JOIN users u ON u.id = m.sender_user_id
       WHERE m.id = ?`,
      [result.insertId]
    );

    res.status(201).json(created);
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// List company announcements
router.get('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT m.id, m.sender_user_id, m.title, m.body, m.is_announcement, m.created_at,
              u.name AS sender_name, r.name AS sender_role
       FROM messages m
       INNER JOIN users u ON u.id = m.sender_user_id
       INNER JOIN roles r ON r.id = u.role_id
       WHERE m.is_announcement = 1
       ORDER BY m.id DESC
       LIMIT 100`
    );
    res.json(rows);
  } catch (err) {
    console.error('Messages list error:', err);
    res.status(500).json({ error: 'Failed to load messages' });
  }
});

// Create a company announcement (also notifies all active users)
router.post('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const { title, body, is_announcement = 1 } = req.body || {};
    if (!title || !body) {
      return res.status(400).json({ error: 'Title and message body are required' });
    }

    const [result] = await pool.query(
      `INSERT INTO messages (sender_user_id, recipient_user_id, title, body, is_announcement, is_read)
       VALUES (?, NULL, ?, ?, ?, 0)`,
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
