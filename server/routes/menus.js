const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, parent_id, name, code, path, icon, sequence_order, is_active
       FROM menus WHERE is_active = 1
       ORDER BY parent_id IS NOT NULL, sequence_order ASC`
    );

    const mains = rows.filter((r) => r.parent_id === null).map((m) => ({ ...m, children: [] }));
    const mainMap = new Map(mains.map((m) => [m.id, m]));
    for (const r of rows) {
      if (r.parent_id !== null && mainMap.has(r.parent_id)) {
        mainMap.get(r.parent_id).children.push(r);
      }
    }
    res.json(mains);
  } catch (err) {
    console.error('Menus error:', err);
    res.status(500).json({ error: 'Failed to load menus' });
  }
});

module.exports = router;
