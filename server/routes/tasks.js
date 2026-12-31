const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

// Get tasks for logged-in user: tab = assigned_to_me | assigned_by_me
router.get('/my', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;
    const tab = req.query.tab === 'assigned_by_me' ? 'assigned_by_me' : 'assigned_to_me';
    const whereCol = tab === 'assigned_by_me' ? 't.assigned_by_user_id' : 't.assigned_to_user_id';

    const [rows] = await pool.query(
      `SELECT t.*,
              u_to.name AS assigned_to_name,
              e_to.emp_id AS assigned_to_emp_id,
              u_by.name AS assigned_by_name,
              e_by.emp_id AS assigned_by_emp_id
       FROM tasks t
       INNER JOIN users u_to ON u_to.id = t.assigned_to_user_id
       LEFT JOIN employees e_to ON e_to.user_id = t.assigned_to_user_id
       INNER JOIN users u_by ON u_by.id = t.assigned_by_user_id
       LEFT JOIN employees e_by ON e_by.user_id = t.assigned_by_user_id
       WHERE ${whereCol} = ?
       ORDER BY t.status = 'Completed' ASC, t.due_date IS NULL ASC, t.due_date ASC, t.id DESC`,
      [userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('My tasks error:', err);
    res.status(500).json({ error: 'Failed to load tasks' });
  }
});

// Get ALL tasks (web portal Task list) with pagination 25 & filters
router.get('/all', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const offset = (page - 1) * limit;

    const { date, due_date, employee, status } = req.query;
    const conditions = [];
    const params = [];

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      conditions.push('t.task_date = ?');
      params.push(date);
    }
    if (due_date && /^\d{4}-\d{2}-\d{2}$/.test(due_date)) {
      conditions.push('t.due_date = ?');
      params.push(due_date);
    }
    if (status && ['Pending', 'Completed'].includes(status)) {
      conditions.push('t.status = ?');
      params.push(status);
    }
    if (employee && employee.trim()) {
      conditions.push('(u_to.name LIKE ? OR e_to.emp_id LIKE ? OR u_by.name LIKE ?)');
      const like = `%${employee.trim()}%`;
      params.push(like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM tasks t
       INNER JOIN users u_to ON u_to.id = t.assigned_to_user_id
       LEFT JOIN employees e_to ON e_to.user_id = t.assigned_to_user_id
       INNER JOIN users u_by ON u_by.id = t.assigned_by_user_id
       ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT t.*,
              u_to.name AS assigned_to_name,
              e_to.emp_id AS assigned_to_emp_id,
              u_by.name AS assigned_by_name,
              e_by.emp_id AS assigned_by_emp_id
       FROM tasks t
       INNER JOIN users u_to ON u_to.id = t.assigned_to_user_id
       LEFT JOIN employees e_to ON e_to.user_id = t.assigned_to_user_id
       INNER JOIN users u_by ON u_by.id = t.assigned_by_user_id
       LEFT JOIN employees e_by ON e_by.user_id = t.assigned_by_user_id
       ${whereSql}
       ORDER BY t.id DESC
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
    console.error('All tasks error:', err);
    res.status(500).json({ error: 'Failed to load all tasks' });
  }
});

// Create a new task
router.post('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const { assigned_to_user_id, due_date, project, task_title, description, task_date } = req.body || {};

    if (!assigned_to_user_id || !project || !task_title) {
      return res.status(400).json({ error: 'Assign To, Project, and Task are required' });
    }

    const assignedBy = req.user.id;
    const assignedTo = Number(assigned_to_user_id);
    const todayStr = new Date().toISOString().slice(0, 10);
    const finalTaskDate = task_date && /^\d{4}-\d{2}-\d{2}$/.test(task_date) ? task_date : todayStr;

    const [result] = await pool.query(
      `INSERT INTO tasks
       (assigned_to_user_id, assigned_by_user_id, project, task_title, description, task_date, due_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [
        assignedTo,
        assignedBy,
        project.trim(),
        task_title.trim(),
        description ? description.trim() : null,
        finalTaskDate,
        due_date || null,
      ]
    );

    const [[created]] = await pool.query(
      `SELECT t.*,
              u_to.name AS assigned_to_name,
              e_to.emp_id AS assigned_to_emp_id,
              u_by.name AS assigned_by_name
       FROM tasks t
       INNER JOIN users u_to ON u_to.id = t.assigned_to_user_id
       LEFT JOIN employees e_to ON e_to.user_id = t.assigned_to_user_id
       INNER JOIN users u_by ON u_by.id = t.assigned_by_user_id
       WHERE t.id = ?`,
      [result.insertId]
    );

    // Notify assignee
    await createNotification({
      userId: assignedTo,
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: `${req.user.name || 'Someone'} assigned you a task: "${task_title.trim()}" (${project.trim()})${due_date ? ` - Due: ${due_date}` : ''}.`,
      referenceId: result.insertId,
    });

    res.status(201).json(created);
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Update task status (Pending / Completed) or details
router.patch('/:id/status', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const { status } = req.body || {};
    if (!['Pending', 'Completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be Pending or Completed' });
    }

    const [[existing]] = await pool.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await pool.query(
      `UPDATE tasks
       SET status = ?, completed_at = ?
       WHERE id = ?`,
      [status, status === 'Completed' ? new Date() : null, req.params.id]
    );

    // Notify assigner when task is marked Completed
    if (status === 'Completed' && existing.status !== 'Completed') {
      await createNotification({
        userId: existing.assigned_by_user_id,
        type: 'task_completed',
        title: 'Task Completed',
        message: `${req.user.name || 'Employee'} completed the task: "${existing.task_title}" (${existing.project}).`,
        referenceId: existing.id,
      });
    }

    const [[updated]] = await pool.query(
      `SELECT t.*,
              u_to.name AS assigned_to_name,
              u_by.name AS assigned_by_name
       FROM tasks t
       INNER JOIN users u_to ON u_to.id = t.assigned_to_user_id
       INNER JOIN users u_by ON u_by.id = t.assigned_by_user_id
       WHERE t.id = ?`,
      [req.params.id]
    );
    res.json(updated);
  } catch (err) {
    console.error('Update task status error:', err);
    res.status(500).json({ error: 'Failed to update task status' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete task error:', err);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
