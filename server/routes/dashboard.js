const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [[{ totalEmployees }]] = await pool.query('SELECT COUNT(*) AS totalEmployees FROM employees');
    const [[{ activeUsers }]] = await pool.query('SELECT COUNT(*) AS activeUsers FROM users WHERE is_active = 1');
    const [[{ totalRoles }]] = await pool.query('SELECT COUNT(*) AS totalRoles FROM roles WHERE is_active = 1');
    const [[{ totalMasterData }]] = await pool.query('SELECT COUNT(*) AS totalMasterData FROM master_data');
    const [[{ upcomingHolidaysCount }]] = await pool.query(
      'SELECT COUNT(*) AS upcomingHolidaysCount FROM holidays WHERE is_active = 1 AND holiday_date >= CURDATE()'
    );
    const [[{ upcomingEventsCount }]] = await pool.query(
      'SELECT COUNT(*) AS upcomingEventsCount FROM events WHERE is_active = 1 AND to_date >= CURDATE()'
    );

    const [upcomingHolidays] = await pool.query(
      `SELECT id, code, name, holiday_date
       FROM holidays
       WHERE is_active = 1 AND holiday_date >= CURDATE()
       ORDER BY holiday_date ASC LIMIT 5`
    );
    const [upcomingEvents] = await pool.query(
      `SELECT id, code, name, from_date, to_date
       FROM events
       WHERE is_active = 1 AND to_date >= CURDATE()
       ORDER BY from_date ASC LIMIT 5`
    );

    res.json({
      stats: {
        totalEmployees,
        activeUsers,
        totalRoles,
        totalMasterData,
        upcomingHolidaysCount,
        upcomingEventsCount,
      },
      upcomingHolidays,
      upcomingEvents,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

module.exports = router;
