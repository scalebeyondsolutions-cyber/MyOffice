const express = require('express');
const bcrypt = require('bcryptjs');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const EMPLOYMENT_TYPES = ['Full Time', 'Probation', 'Part-time', 'Intern'];
const EMPLOYMENT_STATUSES = ['Joined', 'Relieved'];

// Dropdown list of employees marked as reporting managers
router.get('/reporting-managers', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, emp_id, name, designation, department
       FROM employees
       WHERE is_reporting_manager = 1 AND employment_status = 'Joined'
       ORDER BY name ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error('Reporting managers error:', err);
    res.status(500).json({ error: 'Failed to load reporting managers' });
  }
});

// Dropdown list of active users/employees for task assignment
router.get('/user-options', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT u.id AS user_id, u.name, e.emp_id, e.department
       FROM users u
       LEFT JOIN employees e ON e.user_id = u.id
       WHERE u.is_active = 1
       ORDER BY u.name ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error('User options error:', err);
    res.status(500).json({ error: 'Failed to load users list' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const pool = getPool();
    const whereSql = search
      ? 'WHERE e.name LIKE ? OR e.emp_id LIKE ? OR e.email LIKE ? OR e.department LIKE ?'
      : '';
    const params = search ? Array(4).fill(`%${search}%`) : [];

    const [rows] = await pool.query(
      `SELECT e.id, e.user_id, e.emp_id, e.name, e.mobile, e.employee_role, e.designation, e.department,
              e.dob, e.address, e.joining_date, e.employment_type, e.employment_status,
              e.is_reporting_manager, e.email, e.image, r.name AS role_name
       FROM employees e
       INNER JOIN roles r ON r.id = e.employee_role
       ${whereSql}
       ORDER BY e.id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Employees list error:', err);
    res.status(500).json({ error: 'Failed to load employees' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [[employee]] = await pool.query(
      `SELECT e.*, r.name AS role_name
       FROM employees e
       INNER JOIN roles r ON r.id = e.employee_role
       WHERE e.id = ? LIMIT 1`,
      [req.params.id]
    );
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    const [mgrRows] = await pool.query(
      `SELECT manager_employee_id FROM employee_reporting_managers WHERE employee_id = ?`,
      [req.params.id]
    );
    employee.reporting_manager_ids = mgrRows.map((m) => m.manager_employee_id);
    res.json(employee);
  } catch (err) {
    console.error('Employee get error:', err);
    res.status(500).json({ error: 'Failed to load employee' });
  }
});

router.post('/', authenticate, async (req, res) => {
  const {
    name,
    emp_id,
    mobile,
    employee_role,
    designation,
    department,
    dob,
    address,
    joining_date,
    employment_type,
    employment_status,
    is_reporting_manager,
    reporting_manager_ids,
    email,
    password,
    image,
  } = req.body || {};

  if (!name || !emp_id || !employee_role || !email || !password) {
    return res.status(400).json({
      error: 'Name, Emp ID, Role, Email, and Password are required',
    });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (employment_type && !EMPLOYMENT_TYPES.includes(employment_type)) {
    return res.status(400).json({ error: 'Invalid employment type' });
  }
  if (employment_status && !EMPLOYMENT_STATUSES.includes(employment_status)) {
    return res.status(400).json({ error: 'Invalid employment status' });
  }

  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const hash = await bcrypt.hash(password, 10);
    const normalizedEmail = email.trim().toLowerCase();

    const [userResult] = await conn.query(
      `INSERT INTO users (name, email, password, role_id, profile_image, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        normalizedEmail,
        hash,
        Number(employee_role),
        image || null,
        employment_status === 'Relieved' ? 0 : 1,
      ]
    );

    const [empResult] = await conn.query(
      `INSERT INTO employees
       (user_id, emp_id, name, mobile, employee_role, designation, department, dob,
        address, joining_date, employment_type, employment_status, is_reporting_manager, email, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
        emp_id.trim(),
        name.trim(),
        mobile || null,
        Number(employee_role),
        designation || null,
        department || null,
        dob || null,
        address || null,
        joining_date || null,
        employment_type || 'Full Time',
        employment_status || 'Joined',
        is_reporting_manager ? 1 : 0,
        normalizedEmail,
        image || null,
      ]
    );

    if (Array.isArray(reporting_manager_ids) && reporting_manager_ids.length > 0) {
      const mgrValues = reporting_manager_ids
        .map((mid) => Number(mid))
        .filter((mid) => mid > 0 && mid !== empResult.insertId)
        .map((mid) => [empResult.insertId, mid]);
      if (mgrValues.length > 0) {
        await conn.query(
          'INSERT IGNORE INTO employee_reporting_managers (employee_id, manager_employee_id) VALUES ?',
          [mgrValues]
        );
      }
    }

    await conn.commit();
    const [[created]] = await pool.query('SELECT * FROM employees WHERE id = ?', [empResult.insertId]);
    res.status(201).json(created);
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Employee ID or email already exists' });
    }
    console.error('Employee create error:', err);
    res.status(500).json({ error: 'Failed to create employee' });
  } finally {
    conn.release();
  }
});

router.put('/:id', authenticate, async (req, res) => {
  const {
    name,
    emp_id,
    mobile,
    employee_role,
    designation,
    department,
    dob,
    address,
    joining_date,
    employment_type,
    employment_status,
    is_reporting_manager,
    reporting_manager_ids,
    email,
    password,
    image,
  } = req.body || {};

  if (!name || !emp_id || !employee_role || !email) {
    return res.status(400).json({ error: 'Name, Emp ID, Role, and Email are required' });
  }
  if (password && password.length > 0 && password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[existing]] = await conn.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    if (!existing) {
      await conn.rollback();
      return res.status(404).json({ error: 'Employee not found' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const finalImage = image !== undefined ? image : existing.image;

    await conn.query(
      `UPDATE employees
       SET emp_id = ?, name = ?, mobile = ?, employee_role = ?, designation = ?,
           department = ?, dob = ?, address = ?, joining_date = ?,
           employment_type = ?, employment_status = ?, is_reporting_manager = ?, email = ?, image = ?
       WHERE id = ?`,
      [
        emp_id.trim(),
        name.trim(),
        mobile || null,
        Number(employee_role),
        designation || null,
        department || null,
        dob || null,
        address || null,
        joining_date || null,
        employment_type || 'Full Time',
        employment_status || 'Joined',
        is_reporting_manager ? 1 : 0,
        normalizedEmail,
        finalImage,
        req.params.id,
      ]
    );

    if (Array.isArray(reporting_manager_ids)) {
      await conn.query('DELETE FROM employee_reporting_managers WHERE employee_id = ?', [req.params.id]);
      const mgrValues = reporting_manager_ids
        .map((mid) => Number(mid))
        .filter((mid) => mid > 0 && mid !== Number(req.params.id))
        .map((mid) => [Number(req.params.id), mid]);
      if (mgrValues.length > 0) {
        await conn.query(
          'INSERT IGNORE INTO employee_reporting_managers (employee_id, manager_employee_id) VALUES ?',
          [mgrValues]
        );
      }
    }

    if (existing.user_id) {
      if (password && password.length >= 8) {
        const hash = await bcrypt.hash(password, 10);
        await conn.query(
          `UPDATE users SET name = ?, email = ?, password = ?, role_id = ?, profile_image = ?, is_active = ?
           WHERE id = ?`,
          [
            name.trim(),
            normalizedEmail,
            hash,
            Number(employee_role),
            finalImage,
            employment_status === 'Relieved' ? 0 : 1,
            existing.user_id,
          ]
        );
      } else {
        await conn.query(
          `UPDATE users SET name = ?, email = ?, role_id = ?, profile_image = ?, is_active = ?
           WHERE id = ?`,
          [
            name.trim(),
            normalizedEmail,
            Number(employee_role),
            finalImage,
            employment_status === 'Relieved' ? 0 : 1,
            existing.user_id,
          ]
        );
      }
    }

    await conn.commit();
    const [[updated]] = await pool.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    res.json(updated);
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Employee ID or email already exists' });
    }
    console.error('Employee update error:', err);
    res.status(500).json({ error: 'Failed to update employee' });
  } finally {
    conn.release();
  }
});

// Education records CRUD
router.get('/:id/education', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, employee_id, degree, completion_year, percentage, college
       FROM employee_education
       WHERE employee_id = ?
       ORDER BY completion_year DESC, id DESC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('Education list error:', err);
    res.status(500).json({ error: 'Failed to load education records' });
  }
});

router.post('/:id/education', authenticate, async (req, res) => {
  try {
    const { degree, completion_year, percentage, college } = req.body || {};
    if (!degree || !completion_year || percentage === undefined || percentage === '' || !college) {
      return res.status(400).json({ error: 'All education fields are required' });
    }
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO employee_education (employee_id, degree, completion_year, percentage, college)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.id, degree.trim(), Number(completion_year), Number(percentage), college.trim()]
    );
    const [[created]] = await pool.query('SELECT * FROM employee_education WHERE id = ?', [
      result.insertId,
    ]);
    res.status(201).json(created);
  } catch (err) {
    console.error('Education create error:', err);
    res.status(500).json({ error: 'Failed to add education record' });
  }
});

router.put('/:id/education/:eduId', authenticate, async (req, res) => {
  try {
    const { degree, completion_year, percentage, college } = req.body || {};
    if (!degree || !completion_year || percentage === undefined || percentage === '' || !college) {
      return res.status(400).json({ error: 'All education fields are required' });
    }
    const pool = getPool();
    await pool.query(
      `UPDATE employee_education
       SET degree = ?, completion_year = ?, percentage = ?, college = ?
       WHERE id = ? AND employee_id = ?`,
      [
        degree.trim(),
        Number(completion_year),
        Number(percentage),
        college.trim(),
        req.params.eduId,
        req.params.id,
      ]
    );
    const [[updated]] = await pool.query('SELECT * FROM employee_education WHERE id = ?', [
      req.params.eduId,
    ]);
    if (!updated) return res.status(404).json({ error: 'Education record not found' });
    res.json(updated);
  } catch (err) {
    console.error('Education update error:', err);
    res.status(500).json({ error: 'Failed to update education record' });
  }
});

router.delete('/:id/education/:eduId', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM employee_education WHERE id = ? AND employee_id = ?', [
      req.params.eduId,
      req.params.id,
    ]);
    res.json({ success: true });
  } catch (err) {
    console.error('Education delete error:', err);
    res.status(500).json({ error: 'Failed to delete education record' });
  }
});

module.exports = router;
