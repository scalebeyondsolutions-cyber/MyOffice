const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool } = require('../db');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

async function getUserMenus(pool, roleId) {
  const [rows] = await pool.query(
    `SELECT m.id, m.parent_id, m.name, m.code, m.path, m.icon, m.sequence_order
     FROM menus m
     INNER JOIN role_permissions rp ON rp.menu_id = m.id
     WHERE rp.role_id = ? AND m.is_active = 1
     ORDER BY m.parent_id IS NOT NULL, m.sequence_order ASC`,
    [roleId]
  );

  const mainMap = new Map();
  const subs = [];

  for (const row of rows) {
    if (row.parent_id === null) {
      mainMap.set(row.id, { ...row, children: [] });
    } else {
      subs.push(row);
    }
  }

  // If a submenu is permitted but its parent wasn't explicitly checked, fetch the parent too
  const missingParentIds = [...new Set(subs.map((s) => s.parent_id).filter((pid) => !mainMap.has(pid)))];
  if (missingParentIds.length > 0) {
    const [parents] = await pool.query(
      `SELECT id, parent_id, name, code, path, icon, sequence_order
       FROM menus WHERE id IN (?) AND is_active = 1`,
      [missingParentIds]
    );
    for (const p of parents) {
      mainMap.set(p.id, { ...p, children: [] });
    }
  }

  for (const sub of subs) {
    const parent = mainMap.get(sub.parent_id);
    if (parent) {
      parent.children.push(sub);
    }
  }

  return Array.from(mainMap.values())
    .sort((a, b) => a.sequence_order - b.sequence_order)
    .map((m) => ({
      ...m,
      children: m.children.sort((a, b) => a.sequence_order - b.sequence_order),
    }))
    .filter((m) => m.children.length > 0 || m.path);
}

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.password, u.role_id, u.profile_image, u.is_active,
              r.name AS role_name
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE u.email = ? LIMIT 1`,
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ error: 'Your account is deactivated. Please contact admin.' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role_id: user.role_id, role_name: user.role_name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const menus = await getUserMenus(pool, user.role_id);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role_id: user.role_id,
        role_name: user.role_name,
        profile_image: user.profile_image,
      },
      menus,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.role_id, u.profile_image, u.is_active,
              r.name AS role_name,
              e.id AS employee_id, e.emp_id, e.designation, e.department
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN employees e ON e.user_id = u.id
       WHERE u.id = ? LIMIT 1`,
      [req.user.id]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    const user = rows[0];
    let reportingTo = [];
    if (user.employee_id) {
      const [mgrRows] = await pool.query(
        `SELECT m.name
         FROM employee_reporting_managers erm
         INNER JOIN employees m ON m.id = erm.manager_employee_id
         WHERE erm.employee_id = ?
         ORDER BY m.name ASC`,
        [user.employee_id]
      );
      reportingTo = mgrRows.map((m) => m.name);
    }
    user.reporting_to = reportingTo;

    const menus = await getUserMenus(pool, user.role_id);

    res.json({ user, menus });
  } catch (err) {
    console.error('Auth me error:', err);
    res.status(500).json({ error: 'Failed to load session' });
  }
});

// Change password for logged-in user
router.post('/change-password', authenticate, async (req, res) => {
  try {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    if (String(new_password).length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }

    const pool = getPool();
    const [[user]] = await pool.query('SELECT id, password FROM users WHERE id = ? LIMIT 1', [
      req.user.id,
    ]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const valid = await bcrypt.compare(current_password, user.password);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(String(new_password), 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [newHash, req.user.id]);

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

module.exports = router;
