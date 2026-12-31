const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function calcHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) return null;
  const start = new Date(checkIn.replace(' ', 'T'));
  const end = new Date(checkOut.replace(' ', 'T'));
  const diffMs = Math.max(0, end - start);
  return Number((diffMs / (1000 * 60 * 60)).toFixed(2));
}

// Get logged-in employee's attendance (today + monthly summary + history)
router.get('/my', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;
    const month = req.query.month; // optional YYYY-MM

    const [todayRows] = await pool.query(
      `SELECT id, user_id, attendance_date, check_in, check_out, status, notes
       FROM attendance
       WHERE user_id = ? AND attendance_date = CURDATE()
       LIMIT 1`,
      [userId]
    );

    const today = todayRows[0]
      ? { ...todayRows[0], hours: calcHours(todayRows[0].check_in, todayRows[0].check_out) }
      : null;

    let historyQuery = `
      SELECT id, user_id, attendance_date, check_in, check_out, status, notes
      FROM attendance
      WHERE user_id = ?
    `;
    const params = [userId];

    if (month && /^\d{4}-\d{2}$/.test(month)) {
      historyQuery += ' AND DATE_FORMAT(attendance_date, "%Y-%m") = ?';
      params.push(month);
    }

    historyQuery += ' ORDER BY attendance_date DESC LIMIT 31';
    const [rows] = await pool.query(historyQuery, params);

    const history = rows.map((r) => ({
      ...r,
      hours: calcHours(r.check_in, r.check_out),
    }));

    const summary = {
      present: history.filter((r) => r.status === 'Present').length,
      late: history.filter((r) => r.status === 'Late').length,
      absent: history.filter((r) => r.status === 'Absent').length,
      totalHours: Number(
        history.reduce((sum, r) => sum + (r.hours || 0), 0).toFixed(2)
      ),
    };

    res.json({ today, summary, history });
  } catch (err) {
    console.error('My attendance error:', err);
    res.status(500).json({ error: 'Failed to load attendance records' });
  }
});

// Check in for today
router.post('/check-in', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;
    const { notes } = req.body || {};

    const [existing] = await pool.query(
      'SELECT id, check_in FROM attendance WHERE user_id = ? AND attendance_date = CURDATE() LIMIT 1',
      [userId]
    );

    if (existing.length > 0 && existing[0].check_in) {
      return res.status(409).json({ error: 'You have already checked in today' });
    }

    const nowHour = new Date().getHours();
    const status = nowHour >= 10 ? 'Late' : 'Present';

    if (existing.length === 0) {
      await pool.query(
        `INSERT INTO attendance (user_id, attendance_date, check_in, status, notes)
         VALUES (?, CURDATE(), NOW(), ?, ?)`,
        [userId, status, notes || null]
      );
    } else {
      await pool.query(
        `UPDATE attendance SET check_in = NOW(), status = ?, notes = COALESCE(?, notes)
         WHERE id = ?`,
        [status, notes || null, existing[0].id]
      );
    }

    const [[record]] = await pool.query(
      'SELECT id, user_id, attendance_date, check_in, check_out, status, notes FROM attendance WHERE user_id = ? AND attendance_date = CURDATE() LIMIT 1',
      [userId]
    );

    res.status(201).json(record);
  } catch (err) {
    console.error('Check-in error:', err);
    res.status(500).json({ error: 'Failed to check in' });
  }
});

// Check out for today
router.post('/check-out', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;

    const [existing] = await pool.query(
      'SELECT id, check_in, check_out FROM attendance WHERE user_id = ? AND attendance_date = CURDATE() LIMIT 1',
      [userId]
    );

    if (existing.length === 0 || !existing[0].check_in) {
      return res.status(400).json({ error: 'Please check in first before checking out' });
    }
    if (existing[0].check_out) {
      return res.status(409).json({ error: 'You have already checked out today' });
    }

    await pool.query('UPDATE attendance SET check_out = NOW() WHERE id = ?', [existing[0].id]);

    const [[record]] = await pool.query(
      'SELECT id, user_id, attendance_date, check_in, check_out, status, notes FROM attendance WHERE id = ?',
      [existing[0].id]
    );

    res.json({
      ...record,
      hours: calcHours(record.check_in, record.check_out),
    });
  } catch (err) {
    console.error('Check-out error:', err);
    res.status(500).json({ error: 'Failed to check out' });
  }
});

module.exports = router;
