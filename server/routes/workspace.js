import express from 'express';
import { getPool, query } from '../db/pool.js';
import { authenticate, requireCompanyUser } from '../middleware/auth.js';
import { getPagination } from '../utils/pagination.js';
import { computeAttendanceRemarks, currentTimeHHMM, todayYYYYMMDD } from '../utils/attendance.js';

const router = express.Router();
router.use(authenticate, requireCompanyUser);

async function getMyEmployee(companyId, user) {
  const rows = await query(
    `SELECT id, emp_id, name, department, designation, user_id
     FROM employees
     WHERE company_id = ? AND (user_id = ? OR LOWER(email) = LOWER(?))
     LIMIT 1`,
    [companyId, user.id, user.email || user.username]
  );
  return rows[0] || null;
}

async function createNotification(companyId, userId, type, title, message) {
  if (!userId) return;
  await query(
    `INSERT INTO notifications (company_id, user_id, type, title, message, is_read)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [companyId, userId, type, title, message]
  );
}

// =====================================================================
// HELPERS: Employees dropdown & Reporting Managers dropdown
// =====================================================================
router.get('/employees-list', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, emp_id, name, department, designation, is_reporting_manager, user_id
       FROM employees WHERE company_id = ? AND is_active = 1 ORDER BY name ASC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load employees list' });
  }
});

router.get('/reporting-managers', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, emp_id, name, designation, department
       FROM employees WHERE company_id = ? AND is_reporting_manager = 1 AND is_active = 1 ORDER BY name ASC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load reporting managers' });
  }
});

// =====================================================================
// ATTENDANCE: Daily Employee Attendance (Admin)
// =====================================================================
router.get('/attendance', async (req, res) => {
  try {
    const date = (req.query.date || todayYYYYMMDD()).slice(0, 10);
    const employees = await query(
      `SELECT id AS employee_id, emp_id, name, department, designation, user_id
       FROM employees WHERE company_id = ? AND is_active = 1 ORDER BY name ASC`,
      [req.companyId]
    );
    const records = await query(
      `SELECT * FROM attendance WHERE company_id = ? AND attendance_date = ?`,
      [req.companyId, date]
    );
    const recMap = new Map(records.map((r) => [r.employee_id, r]));

    const rows = employees.map((emp) => {
      const existing = recMap.get(emp.employee_id);
      if (existing) {
        return {
          ...emp,
          attendance_id: existing.id,
          attendance_date: date,
          status: existing.status,
          in_time: existing.in_time || '09:00',
          out_time: existing.out_time || '16:00',
          mode: existing.mode || 'Manual Entry',
          remark: existing.remark || 'Full Day',
          is_late: existing.is_late,
          is_early: existing.is_early,
          is_approved: Boolean(existing.is_approved),
        };
      }
      const computed = computeAttendanceRemarks('Present', '09:00', '16:00');
      return {
        ...emp,
        attendance_id: null,
        attendance_date: date,
        status: 'Present',
        in_time: '09:00',
        out_time: '16:00',
        mode: 'Manual Entry',
        remark: computed.remark,
        is_late: computed.is_late,
        is_early: computed.is_early,
        is_approved: false,
      };
    });

    res.json({ date, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load attendance' });
  }
});

router.post('/attendance/submit', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const date = (req.body?.date || todayYYYYMMDD()).slice(0, 10);
    const approve = Boolean(req.body?.approve);
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];

    await conn.beginTransaction();
    for (const item of entries) {
      const empId = Number(item.employee_id);
      if (!empId) continue;
      const status = ['Present', 'Absent', 'OD'].includes(item.status) ? item.status : 'Present';
      const inTime = item.in_time || '09:00';
      const outTime = item.out_time || '16:00';
      const mode = item.mode === 'Mobile App' ? 'Mobile App' : 'Manual Entry';
      const { remark, is_late, is_early } = computeAttendanceRemarks(status, inTime, outTime);

      await conn.execute(
        `INSERT INTO attendance (
          company_id, employee_id, attendance_date, status, in_time, out_time, mode, remark,
          is_late, is_early, is_approved, approved_by, approved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          status=VALUES(status),
          in_time=VALUES(in_time),
          out_time=VALUES(out_time),
          mode=VALUES(mode),
          remark=VALUES(remark),
          is_late=VALUES(is_late),
          is_early=VALUES(is_early),
          is_approved=IF(VALUES(is_approved)=1, 1, is_approved),
          approved_by=IF(VALUES(is_approved)=1, VALUES(approved_by), approved_by),
          approved_at=IF(VALUES(is_approved)=1, NOW(), approved_at)`,
        [
          req.companyId, empId, date, status, inTime, outTime, mode, remark,
          is_late, is_early, approve ? 1 : 0, approve ? req.user.id : null, approve ? new Date() : null,
        ]
      );

      if (approve) {
        const [empRows] = await conn.execute(
          `SELECT user_id FROM employees WHERE id = ? AND company_id = ? LIMIT 1`,
          [empId, req.companyId]
        );
        if (empRows.length && empRows[0].user_id) {
          await conn.execute(
            `INSERT INTO notifications (company_id, user_id, type, title, message, is_read)
             VALUES (?, ?, 'attendance_approved', ?, ?, 0)`,
            [
              req.companyId,
              empRows[0].user_id,
              'Attendance Approved',
              `Your attendance for ${date} (${status} - ${remark}) has been approved.`,
            ]
          );
        }
      }
    }
    await conn.commit();
    res.json({ message: approve ? 'Attendance approved and saved successfully.' : 'Attendance saved successfully.' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to save attendance' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// ATTENDANCE: Monthly View Matrix
// =====================================================================
router.get('/attendance/monthly', async (req, res) => {
  try {
    const month = (req.query.month || new Date().toISOString().slice(0, 7)).slice(0, 7);
    const [yearStr, monthStr] = month.split('-');
    const year = Number(yearStr);
    const mNum = Number(monthStr);
    const daysInMonth = new Date(year, mNum, 0).getDate();
    const startDate = `${month}-01`;
    const endDate = `${month}-${String(daysInMonth).padStart(2, '0')}`;

    const employees = await query(
      `SELECT id AS employee_id, emp_id, name, department
       FROM employees WHERE company_id = ? AND is_active = 1 ORDER BY name ASC`,
      [req.companyId]
    );
    const records = await query(
      `SELECT employee_id, attendance_date, status, is_late, is_early, remark, in_time, out_time
       FROM attendance
       WHERE company_id = ? AND attendance_date BETWEEN ? AND ?`,
      [req.companyId, startDate, endDate]
    );

    const byEmp = new Map();
    for (const r of records) {
      if (!byEmp.has(r.employee_id)) byEmp.set(r.employee_id, {});
      const dayNum = Number(String(r.attendance_date).slice(8, 10));
      byEmp.get(r.employee_id)[dayNum] = r;
    }

    const matrix = employees.map((emp) => {
      const empRecs = byEmp.get(emp.employee_id) || {};
      const days = {};
      let present = 0;
      let absent = 0;
      let od = 0;
      let late = 0;
      let early = 0;

      for (let d = 1; d <= daysInMonth; d++) {
        const rec = empRecs[d];
        if (!rec) {
          days[d] = '';
          continue;
        }
        if (rec.status === 'Present') {
          days[d] = 'P';
          present++;
        } else if (rec.status === 'Absent') {
          days[d] = 'Ab';
          absent++;
        } else if (rec.status === 'OD') {
          days[d] = 'OD';
          od++;
        }
        if (rec.is_late) late++;
        if (rec.is_early) early++;
      }

      return {
        ...emp,
        days,
        totals: { present, absent, od, late, early },
      };
    });

    res.json({ month, daysInMonth, data: matrix });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load monthly attendance' });
  }
});

// =====================================================================
// ATTENDANCE: My Attendance + Check In / Check Out (Web & Mobile)
// =====================================================================
router.get('/my-attendance', async (req, res) => {
  try {
    const month = (req.query.month || new Date().toISOString().slice(0, 7)).slice(0, 7);
    const [yearStr, monthStr] = month.split('-');
    const daysInMonth = new Date(Number(yearStr), Number(monthStr), 0).getDate();
    const startDate = `${month}-01`;
    const endDate = `${month}-${String(daysInMonth).padStart(2, '0')}`;

    const emp = await getMyEmployee(req.companyId, req.user);
    if (!emp) {
      return res.json({ month, daysInMonth, employee: null, today: null, data: [] });
    }

    const records = await query(
      `SELECT * FROM attendance
       WHERE company_id = ? AND employee_id = ? AND attendance_date BETWEEN ? AND ?
       ORDER BY attendance_date ASC`,
      [req.companyId, emp.id, startDate, endDate]
    );
    const recMap = new Map(records.map((r) => [String(r.attendance_date).slice(0, 10), r]));
    const today = todayYYYYMMDD();

    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${month}-${String(d).padStart(2, '0')}`;
      const r = recMap.get(dateStr);
      days.push({
        date: dateStr,
        status: r ? r.status : '—',
        in_time: r ? r.in_time : '—',
        out_time: r ? r.out_time : '—',
        mode: r ? r.mode : '—',
        remark: r ? r.remark : '—',
        is_approved: r ? Boolean(r.is_approved) : false,
      });
    }

    res.json({
      month,
      daysInMonth,
      employee: emp,
      today: recMap.get(today) || null,
      data: days,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load my attendance' });
  }
});

router.post('/attendance/check-in', async (req, res) => {
  try {
    const emp = await getMyEmployee(req.companyId, req.user);
    if (!emp) {
      return res.status(400).json({ message: 'No employee profile linked to your user account.' });
    }
    const date = todayYYYYMMDD();
    const inTime = req.body?.time || currentTimeHHMM();
    const mode = req.body?.mode === 'Mobile App' ? 'Mobile App' : 'Mobile App';
    const existing = await query(
      `SELECT id, out_time FROM attendance WHERE company_id = ? AND employee_id = ? AND attendance_date = ? LIMIT 1`,
      [req.companyId, emp.id, date]
    );
    const outTime = existing[0]?.out_time || '16:00';
    const { remark, is_late, is_early } = computeAttendanceRemarks('Present', inTime, outTime);

    await query(
      `INSERT INTO attendance (company_id, employee_id, attendance_date, status, in_time, out_time, mode, remark, is_late, is_early, is_approved)
       VALUES (?, ?, ?, 'Present', ?, ?, ?, ?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE
         status='Present', in_time=VALUES(in_time), mode=VALUES(mode), remark=VALUES(remark),
         is_late=VALUES(is_late), is_early=VALUES(is_early)`,
      [req.companyId, emp.id, date, inTime, outTime, mode, remark, is_late, is_early]
    );

    res.json({ message: `Checked in at ${inTime}`, date, in_time: inTime, remark });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Check-in failed' });
  }
});

router.post('/attendance/check-out', async (req, res) => {
  try {
    const emp = await getMyEmployee(req.companyId, req.user);
    if (!emp) {
      return res.status(400).json({ message: 'No employee profile linked to your user account.' });
    }
    const date = todayYYYYMMDD();
    const outTime = req.body?.time || currentTimeHHMM();
    const mode = req.body?.mode === 'Mobile App' ? 'Mobile App' : 'Mobile App';
    const existing = await query(
      `SELECT id, in_time FROM attendance WHERE company_id = ? AND employee_id = ? AND attendance_date = ? LIMIT 1`,
      [req.companyId, emp.id, date]
    );
    const inTime = existing[0]?.in_time || '09:00';
    const { remark, is_late, is_early } = computeAttendanceRemarks('Present', inTime, outTime);

    await query(
      `INSERT INTO attendance (company_id, employee_id, attendance_date, status, in_time, out_time, mode, remark, is_late, is_early, is_approved)
       VALUES (?, ?, ?, 'Present', ?, ?, ?, ?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE
         out_time=VALUES(out_time), mode=VALUES(mode), remark=VALUES(remark),
         is_late=VALUES(is_late), is_early=VALUES(is_early)`,
      [req.companyId, emp.id, date, inTime, outTime, mode, remark, is_late, is_early]
    );

    res.json({ message: `Checked out at ${outTime}`, date, out_time: outTime, remark });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Check-out failed' });
  }
});

// =====================================================================
// TASKS (Admin All Tasks + My Tasks: Assigned to Me / Assigned by Me)
// =====================================================================
router.get('/tasks', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const conditions = ['t.company_id = ?'];
    const params = [req.companyId];

    if (req.query.date) {
      conditions.push('t.task_date = ?');
      params.push(req.query.date);
    }
    if (req.query.due_date) {
      conditions.push('t.due_date = ?');
      params.push(req.query.due_date);
    }
    if (req.query.status && ['Pending', 'Completed'].includes(req.query.status)) {
      conditions.push('t.status = ?');
      params.push(req.query.status);
    }
    if (req.query.employee_name?.trim()) {
      conditions.push('e.name LIKE ?');
      params.push(`%${req.query.employee_name.trim()}%`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM tasks t
       LEFT JOIN employees e ON e.id = t.assigned_to_employee_id
       ${where}`,
      params
    );
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT t.*, e.name AS assigned_to_name, e.emp_id AS assigned_to_emp_id,
              u.full_name AS assigned_by_name
       FROM tasks t
       LEFT JOIN employees e ON e.id = t.assigned_to_employee_id
       LEFT JOIN users u ON u.id = t.assigned_by_user_id
       ${where}
       ORDER BY t.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load tasks' });
  }
});

router.get('/my-tasks', async (req, res) => {
  try {
    const emp = await getMyEmployee(req.companyId, req.user);
    const assignedToMe = emp
      ? await query(
          `SELECT t.*, e.name AS assigned_to_name, u.full_name AS assigned_by_name
           FROM tasks t
           LEFT JOIN employees e ON e.id = t.assigned_to_employee_id
           LEFT JOIN users u ON u.id = t.assigned_by_user_id
           WHERE t.company_id = ? AND t.assigned_to_employee_id = ?
           ORDER BY t.id DESC`,
          [req.companyId, emp.id]
        )
      : [];

    const assignedByMe = await query(
      `SELECT t.*, e.name AS assigned_to_name, u.full_name AS assigned_by_name
       FROM tasks t
       LEFT JOIN employees e ON e.id = t.assigned_to_employee_id
       LEFT JOIN users u ON u.id = t.assigned_by_user_id
       WHERE t.company_id = ? AND t.assigned_by_user_id = ?
       ORDER BY t.id DESC`,
      [req.companyId, req.user.id]
    );

    res.json({ assignedToMe, assignedByMe });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load my tasks' });
  }
});

router.post('/tasks', async (req, res) => {
  try {
    const { assigned_to_employee_id, due_date, project = '', title, description = '' } = req.body || {};
    if (!assigned_to_employee_id || !title?.trim()) {
      return res.status(400).json({ message: 'Assign To and Task title are required' });
    }
    const taskDate = todayYYYYMMDD();
    const result = await query(
      `INSERT INTO tasks (company_id, assigned_to_employee_id, assigned_by_user_id, project, title, description, task_date, due_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [req.companyId, Number(assigned_to_employee_id), req.user.id, project.trim(), title.trim(), description.trim(), taskDate, due_date || null]
    );

    // Notify assigned employee
    const empRows = await query(
      `SELECT user_id FROM employees WHERE id = ? AND company_id = ? LIMIT 1`,
      [Number(assigned_to_employee_id), req.companyId]
    );
    if (empRows.length && empRows[0].user_id) {
      await createNotification(
        req.companyId,
        empRows[0].user_id,
        'task_assigned',
        'New Task Assigned',
        `${req.user.full_name || req.user.username} assigned you: "${title.trim()}"${due_date ? ` (Due: ${due_date})` : ''}`
      );
    }

    res.status(201).json({ id: result.insertId, message: 'Task created and assigned successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create task' });
  }
});

router.put('/tasks/:id/status', async (req, res) => {
  try {
    const status = req.body?.status === 'Completed' ? 'Completed' : 'Pending';
    const taskRows = await query(
      `SELECT id, title, assigned_by_user_id FROM tasks WHERE id = ? AND company_id = ? LIMIT 1`,
      [req.params.id, req.companyId]
    );
    if (!taskRows.length) return res.status(404).json({ message: 'Task not found' });

    await query(
      `UPDATE tasks SET status = ?, completed_at = ? WHERE id = ? AND company_id = ?`,
      [status, status === 'Completed' ? new Date() : null, req.params.id, req.companyId]
    );

    if (status === 'Completed' && taskRows[0].assigned_by_user_id) {
      await createNotification(
        req.companyId,
        taskRows[0].assigned_by_user_id,
        'task_completed',
        'Task Completed',
        `${req.user.full_name || req.user.username} marked task "${taskRows[0].title}" as Completed.`
      );
    }

    res.json({ message: `Task marked as ${status}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update task status' });
  }
});

// =====================================================================
// WORK STATUS (Admin All + My Work Status)
// =====================================================================
router.get('/work-status', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const conditions = ['ws.company_id = ?'];
    const params = [req.companyId];

    if (req.query.date) {
      conditions.push('ws.work_date = ?');
      params.push(req.query.date);
    }
    if (req.query.employee_name?.trim()) {
      conditions.push('(e.name LIKE ? OR u.full_name LIKE ?)');
      params.push(`%${req.query.employee_name.trim()}%`, `%${req.query.employee_name.trim()}%`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM work_status ws
       LEFT JOIN employees e ON e.id = ws.employee_id
       LEFT JOIN users u ON u.id = ws.user_id
       ${where}`,
      params
    );
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT ws.*, COALESCE(e.name, u.full_name, u.username) AS employee_name
       FROM work_status ws
       LEFT JOIN employees e ON e.id = ws.employee_id
       LEFT JOIN users u ON u.id = ws.user_id
       ${where}
       ORDER BY ws.work_date DESC, ws.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load work status' });
  }
});

router.get('/my-work-status', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, work_date, project, work_done, description, created_at
       FROM work_status WHERE company_id = ? AND user_id = ?
       ORDER BY work_date DESC, id DESC`,
      [req.companyId, req.user.id]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load my work status' });
  }
});

router.post('/my-work-status', async (req, res) => {
  try {
    const { work_date, project = '', work_done, description = '' } = req.body || {};
    if (!work_done?.trim()) {
      return res.status(400).json({ message: 'Work Done is required' });
    }
    const emp = await getMyEmployee(req.companyId, req.user);
    const result = await query(
      `INSERT INTO work_status (company_id, employee_id, user_id, work_date, project, work_done, description)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.companyId, emp?.id || null, req.user.id, work_date || todayYYYYMMDD(), project.trim(), work_done.trim(), description.trim()]
    );
    res.status(201).json({ id: result.insertId, message: 'Work status saved' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to save work status' });
  }
});

// =====================================================================
// NOTIFICATIONS & ANNOUNCEMENTS
// =====================================================================
router.get('/notifications', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, type, title, message, is_read, created_at
       FROM notifications WHERE company_id = ? AND user_id = ?
       ORDER BY id DESC LIMIT 100`,
      [req.companyId, req.user.id]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load notifications' });
  }
});

router.put('/notifications/:id/read', async (req, res) => {
  try {
    await query(
      `UPDATE notifications SET is_read = 1 WHERE id = ? AND company_id = ? AND user_id = ?`,
      [req.params.id, req.companyId, req.user.id]
    );
    res.json({ message: 'Marked as read' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to mark notification read' });
  }
});

router.post('/notifications/announce', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const { title, message } = req.body || {};
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ message: 'Title and message are required' });
    }
    const [users] = await conn.execute(
      `SELECT id FROM users WHERE company_id = ? AND is_active = 1`,
      [req.companyId]
    );
    await conn.beginTransaction();
    for (const u of users) {
      await conn.execute(
        `INSERT INTO notifications (company_id, user_id, type, title, message, is_read)
         VALUES (?, ?, 'announcement', ?, ?, 0)`,
        [req.companyId, u.id, title.trim(), message.trim()]
      );
    }
    await conn.commit();
    res.status(201).json({ message: `Announcement sent to ${users.length} users.` });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to send announcement' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// COMPANY CALENDAR (Holidays + Events + Meetings)
// =====================================================================
router.get('/calendar', async (req, res) => {
  try {
    const month = (req.query.month || new Date().toISOString().slice(0, 7)).slice(0, 7);
    const [yearStr, monthStr] = month.split('-');
    const daysInMonth = new Date(Number(yearStr), Number(monthStr), 0).getDate();
    const startDate = `${month}-01`;
    const endDate = `${month}-${String(daysInMonth).padStart(2, '0')}`;

    const holidays = await query(
      `SELECT id, code, name AS title, holiday_date AS date, 'holiday' AS kind
       FROM holidays WHERE company_id = ? AND is_active = 1 AND holiday_date BETWEEN ? AND ?`,
      [req.companyId, startDate, endDate]
    );
    const events = await query(
      `SELECT id, code, name AS title, from_date AS start_date, to_date AS end_date, 'event' AS kind
       FROM events WHERE company_id = ? AND is_active = 1 AND from_date <= ? AND to_date >= ?`,
      [req.companyId, endDate, startDate]
    );
    const meetings = await query(
      `SELECT id, title, meeting_date AS date, meeting_time, description, 'meeting' AS kind
       FROM meetings WHERE company_id = ? AND meeting_date BETWEEN ? AND ?`,
      [req.companyId, startDate, endDate]
    );

    res.json({ month, daysInMonth, holidays, events, meetings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load company calendar' });
  }
});

router.post('/meetings', async (req, res) => {
  try {
    const { title, meeting_date, meeting_time = '', description = '' } = req.body || {};
    if (!title?.trim() || !meeting_date) {
      return res.status(400).json({ message: 'Meeting title and date are required' });
    }
    const result = await query(
      `INSERT INTO meetings (company_id, title, meeting_date, meeting_time, description, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.companyId, title.trim(), meeting_date, meeting_time, description.trim(), req.user.id]
    );
    res.status(201).json({ id: result.insertId, message: 'Meeting scheduled' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to schedule meeting' });
  }
});

export default router;
