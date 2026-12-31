const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT r.id, r.name, r.description, r.is_active,
              COUNT(rp.id) AS permission_count
       FROM roles r
       LEFT JOIN role_permissions rp ON rp.role_id = r.id
       GROUP BY r.id
       ORDER BY r.id ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error('Roles list error:', err);
    res.status(500).json({ error: 'Failed to load roles' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { name, description, is_active = 1 } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Role name is required' });
    }
    const pool = getPool();
    const [result] = await pool.query(
      'INSERT INTO roles (name, description, is_active) VALUES (?, ?, ?)',
      [name.trim(), description || null, is_active ? 1 : 0]
    );
    const [[created]] = await pool.query('SELECT * FROM roles WHERE id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Role name already exists' });
    }
    console.error('Role create error:', err);
    res.status(500).json({ error: 'Failed to create role' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const { name, description, is_active = 1 } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Role name is required' });
    }
    const pool = getPool();
    await pool.query(
      'UPDATE roles SET name = ?, description = ?, is_active = ? WHERE id = ?',
      [name.trim(), description || null, is_active ? 1 : 0, req.params.id]
    );
    const [[updated]] = await pool.query('SELECT * FROM roles WHERE id = ?', [req.params.id]);
    if (!updated) return res.status(404).json({ error: 'Role not found' });
    res.json(updated);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Role name already exists' });
    }
    console.error('Role update error:', err);
    res.status(500).json({ error: 'Failed to update role' });
  }
});

router.get('/:id/permissions', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT menu_id FROM role_permissions WHERE role_id = ?', [
      req.params.id,
    ]);
    res.json(rows.map((r) => r.menu_id));
  } catch (err) {
    console.error('Role permissions get error:', err);
    res.status(500).json({ error: 'Failed to load role permissions' });
  }
});

router.put('/:id/permissions', authenticate, async (req, res) => {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    const { menuIds } = req.body || {};
    if (!Array.isArray(menuIds)) {
      return res.status(400).json({ error: 'menuIds must be an array' });
    }

    await conn.beginTransaction();
    await conn.query('DELETE FROM role_permissions WHERE role_id = ?', [req.params.id]);

    for (const menuId of menuIds) {
      await conn.query('INSERT IGNORE INTO role_permissions (role_id, menu_id) VALUES (?, ?)', [
        req.params.id,
        Number(menuId),
      ]);
    }
    await conn.commit();
    res.json({ success: true, count: menuIds.length });
  } catch (err) {
    await conn.rollback();
    console.error('Role permissions update error:', err);
    res.status(500).json({ error: 'Failed to update role permissions' });
  } finally {
    conn.release();
  }
});

module.exports = router;
