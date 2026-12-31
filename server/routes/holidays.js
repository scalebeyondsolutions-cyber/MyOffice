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

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM holidays ${whereSql}`, params);
    const [rows] = await pool.query(
      `SELECT id, code, name, holiday_date, is_active
       FROM holidays ${whereSql}
       ORDER BY holiday_date ASC, id ASC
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
    console.error('Holidays list error:', err);
    res.status(500).json({ error: 'Failed to load holidays' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { code, name, holiday_date, is_active = 1 } = req.body || {};
    if (!code || !name || !holiday_date) {
      return res.status(400).json({ error: 'Code, holiday name, and date are required' });
    }
    const pool = getPool();
    const [result] = await pool.query(
      'INSERT INTO holidays (code, name, holiday_date, is_active) VALUES (?, ?, ?, ?)',
      [code.trim().toUpperCase(), name.trim(), holiday_date, is_active ? 1 : 0]
    );
    const [[created]] = await pool.query('SELECT * FROM holidays WHERE id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Holiday code already exists' });
    }
    console.error('Holiday create error:', err);
    res.status(500).json({ error: 'Failed to create holiday' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const { code, name, holiday_date, is_active = 1 } = req.body || {};
    if (!code || !name || !holiday_date) {
      return res.status(400).json({ error: 'Code, holiday name, and date are required' });
    }
    const pool = getPool();
    await pool.query(
      'UPDATE holidays SET code = ?, name = ?, holiday_date = ?, is_active = ? WHERE id = ?',
      [code.trim().toUpperCase(), name.trim(), holiday_date, is_active ? 1 : 0, req.params.id]
    );
    const [[updated]] = await pool.query('SELECT * FROM holidays WHERE id = ?', [req.params.id]);
    if (!updated) return res.status(404).json({ error: 'Holiday not found' });
    res.json(updated);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Holiday code already exists' });
    }
    console.error('Holiday update error:', err);
    res.status(500).json({ error: 'Failed to update holiday' });
  }
});

module.exports = router;
