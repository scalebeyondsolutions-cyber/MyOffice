const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get logged-in user's work status list
router.get('/my', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const { date } = req.query;
    const conditions = ['ws.user_id = ?'];
    const params = [req.user.id];

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      conditions.push('ws.work_date = ?');
      params.push(date);
    }

    const [rows] = await pool.query(
      `SELECT ws.id, ws.user_id, ws.work_date, ws.project, ws.work_done, ws.description, ws.created_at
       FROM work_status ws
       WHERE ${conditions.join(' AND ')}
       ORDER BY ws.work_date DESC, ws.id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('My work status error:', err);
    res.status(500).json({ error: 'Failed to load work status' });
  }
});

// Get ALL employees' work status with pagination 25 & filters (date, employee)
router.get('/all', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const offset = (page - 1) * limit;

    const { date, employee } = req.query;
    const conditions = [];
    const params = [];

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      conditions.push('ws.work_date = ?');
      params.push(date);
    }
    if (employee && employee.trim()) {
      conditions.push('(u.name LIKE ? OR e.emp_id LIKE ?)');
      const like = `%${employee.trim()}%`;
      params.push(like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM work_status ws
       INNER JOIN users u ON u.id = ws.user_id
       LEFT JOIN employees e ON e.user_id = ws.user_id
       ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT ws.id, ws.user_id, ws.work_date, ws.project, ws.work_done, ws.description, ws.created_at,
              u.name AS employee_name, e.emp_id, e.department
       FROM work_status ws
       INNER JOIN users u ON u.id = ws.user_id
       LEFT JOIN employees e ON e.user_id = ws.user_id
       ${whereSql}
       ORDER BY ws.work_date DESC, ws.id DESC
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
    console.error('All work status error:', err);
    res.status(500).json({ error: 'Failed to load work status list' });
  }
});

// Add work status entry
router.post('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const { work_date, project, work_done, description } = req.body || {};
    if (!project || !work_done) {
      return res.status(400).json({ error: 'Project and Work Done are required' });
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    const finalDate = work_date && /^\d{4}-\d{2}-\d{2}$/.test(work_date) ? work_date : todayStr;

    const [result] = await pool.query(
      `INSERT INTO work_status (user_id, work_date, project, work_done, description)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, finalDate, project.trim(), work_done.trim(), description ? description.trim() : null]
    );
    const [[created]] = await pool.query('SELECT * FROM work_status WHERE id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    console.error('Create work status error:', err);
    res.status(500).json({ error: 'Failed to add work status' });
  }
});

// Update own work status entry
router.put('/:id', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const { work_date, project, work_done, description } = req.body || {};
    if (!project || !work_done) {
      return res.status(400).json({ error: 'Project and Work Done are required' });
    }
    await pool.query(
      `UPDATE work_status
       SET work_date = COALESCE(?, work_date), project = ?, work_done = ?, description = ?
       WHERE id = ? AND user_id = ?`,
      [work_date || null, project.trim(), work_done.trim(), description ? description.trim() : null, req.params.id, req.user.id]
    );
    const [[updated]] = await pool.query('SELECT * FROM work_status WHERE id = ?', [req.params.id]);
    if (!updated) return res.status(404).json({ error: 'Work status entry not found' });
    res.json(updated);
  } catch (err) {
    console.error('Update work status error:', err);
    res.status(500).json({ error: 'Failed to update work status' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM work_status WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete work status error:', err);
    res.status(500).json({ error: 'Failed to delete work status' });
  }
});

module.exports = router;
