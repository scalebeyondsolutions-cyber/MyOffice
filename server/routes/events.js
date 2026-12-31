const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const offset = (page - 1) * limit;

    const whereSql = search ? 'WHERE name LIKE ?' : '';
    const params = search ? [`%${search}%`] : [];
    const pool = getPool();

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM events ${whereSql}`, params);
    const [rows] = await pool.query(
      `SELECT id, code, name, event_type, from_date, to_date, is_active
       FROM events ${whereSql}
       ORDER BY from_date ASC, id ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error('Events list error:', err);
    res.status(500).json({ error: 'Failed to load events' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { code, name, event_type = 'Event', from_date, to_date, is_active = 1 } = req.body || {};
    if (!code || !name || !from_date || !to_date) {
      return res.status(400).json({ error: 'Code, event name, from date, and to date are required' });
    }
    if (to_date < from_date) {
      return res.status(400).json({ error: 'To Date cannot be before From Date' });
    }
    const finalType = event_type === 'Meeting' ? 'Meeting' : 'Event';
    const pool = getPool();
    const [result] = await pool.query(
      'INSERT INTO events (code, name, event_type, from_date, to_date, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [code.trim().toUpperCase(), name.trim(), finalType, from_date, to_date, is_active ? 1 : 0]
    );
    const [[created]] = await pool.query('SELECT * FROM events WHERE id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Event code already exists' });
    }
    console.error('Event create error:', err);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const { code, name, event_type = 'Event', from_date, to_date, is_active = 1 } = req.body || {};
    if (!code || !name || !from_date || !to_date) {
      return res.status(400).json({ error: 'Code, event name, from date, and to date are required' });
    }
    if (to_date < from_date) {
      return res.status(400).json({ error: 'To Date cannot be before From Date' });
    }
    const finalType = event_type === 'Meeting' ? 'Meeting' : 'Event';
    const pool = getPool();
    await pool.query(
      'UPDATE events SET code = ?, name = ?, event_type = ?, from_date = ?, to_date = ?, is_active = ? WHERE id = ?',
      [code.trim().toUpperCase(), name.trim(), finalType, from_date, to_date, is_active ? 1 : 0, req.params.id]
    );
    const [[updated]] = await pool.query('SELECT * FROM events WHERE id = ?', [req.params.id]);
    if (!updated) return res.status(404).json({ error: 'Event not found' });
    res.json(updated);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Event code already exists' });
    }
    console.error('Event update error:', err);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

module.exports = router;
