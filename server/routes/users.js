const express = require('express');
const bcrypt = require('bcryptjs');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const roleId = req.query.roleId ? Number(req.query.roleId) : null;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const offset = (page - 1) * limit;

    const where = [];
    const params = [];

    if (search) {
      where.push('u.name LIKE ?');
      params.push(`%${search}%`);
    }
    if (roleId) {
      where.push('u.role_id = ?');
      params.push(roleId);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const pool = getPool();

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM users u ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.role_id, u.profile_image, u.is_active,
              r.name AS role_name
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       ${whereSql}
       ORDER BY u.id DESC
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
    console.error('Users list error:', err);
    res.status(500).json({ error: 'Failed to load users' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const { name, role_id, is_active = 1, password } = req.body || {};
    if (!name || !name.trim() || !role_id) {
      return res.status(400).json({ error: 'User name and role are required' });
    }

    const pool = getPool();
    if (password && password.length > 0) {
      if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters' });
      }
      const hash = await bcrypt.hash(password, 10);
      await pool.query(
        'UPDATE users SET name = ?, role_id = ?, is_active = ?, password = ? WHERE id = ?',
        [name.trim(), Number(role_id), is_active ? 1 : 0, hash, req.params.id]
      );
    } else {
      await pool.query(
        'UPDATE users SET name = ?, role_id = ?, is_active = ? WHERE id = ?',
        [name.trim(), Number(role_id), is_active ? 1 : 0, req.params.id]
      );
    }

    const [[updated]] = await pool.query(
      `SELECT u.id, u.name, u.email, u.role_id, u.profile_image, u.is_active, r.name AS role_name
       FROM users u INNER JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
      [req.params.id]
    );
    if (!updated) return res.status(404).json({ error: 'User not found' });
    res.json(updated);
  } catch (err) {
    console.error('User update error:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

module.exports = router;
