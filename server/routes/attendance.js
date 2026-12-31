const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

const DEFAULT_IN_TIME = '09:00';
const DEFAULT_OUT_TIME = '16:00';

function toMinutes(timeStr) {
  if (!timeStr) return null;
  const parts = String(timeStr).trim().split(':');
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function extractTimeHHMM(dateTimeStr) {
  if (!dateTimeStr) return '';
  const str = String(dateTimeStr);
  if (str.length >= 16 && (str.includes(' ') || str.includes('T'))) {
    return str.slice(11, 16);
  }
  if (/^\d{2}:\d{2}/.test(str)) {
    return str.slice(0, 5);
  }
  return '';
}

function calcHoursFromTimes(inTime, outTime) {
  const startMin = toMinutes(inTime);
  const endMin = toMinutes(outTime);
  if (startMin === null || endMin === null || endMin < startMin) return null;
  return Number(((endMin - startMin) / 60).toFixed(2));
}

function computeAttendanceMetrics(status, inTime, outTime) {
  const normalizedStatus = status || 'Present';

  if (normalizedStatus === 'Absent') {
    return {
      status: 'Absent',
      in_time: '',
      out_time: '',
      hours: 0,
      is_late: 0,
      is_early: 0,
      remarks: 'Absent',
    };
  }

  if (normalizedStatus === 'OD') {
    const finalIn = inTime || DEFAULT_IN_TIME;
    const finalOut = outTime || DEFAULT_OUT_TIME;
    return {
      status: 'OD',
      in_time: finalIn,
      out_time: finalOut,
      hours: calcHoursFromTimes(finalIn, finalOut) ?? 7,
      is_late: 0,
      is_early: 0,
      remarks: 'On Duty',
    };
  }

  const finalIn = inTime || DEFAULT_IN_TIME;
  const finalOut = outTime || '';
  const inMin = toMinutes(finalIn);
  const outMin = toMinutes(finalOut);
  const defaultInMin = toMinutes(DEFAULT_IN_TIME); // 09:00 = 540
  const defaultOutMin = toMinutes(DEFAULT_OUT_TIME); // 16:00 = 960

  const isLate = inMin !== null && inMin > defaultInMin ? 1 : 0;
  const isEarly = outMin !== null && outMin < defaultOutMin ? 1 : 0;
  const hours = finalOut ? calcHoursFromTimes(finalIn, finalOut) : null;

  const isHalfDay =
    normalizedStatus === 'Half Day' || (hours !== null && hours > 0 && hours < 5);

  const remarkParts = [];
  if (isHalfDay) {
    remarkParts.push('Half Day');
  } else {
    remarkParts.push('Full Day');
  }
  if (isLate) {
    remarkParts.push('Late Attendance');
  }
  if (isEarly) {
    remarkParts.push('Early Attendance');
  }

  return {
    status: isHalfDay ? 'Half Day' : 'Present',
    in_time: finalIn,
    out_time: finalOut,
    hours,
    is_late: isLate,
    is_early: isEarly,
    remarks: remarkParts.join(', '),
  };
}

function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function currentMonthStr() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

function todayDateStr() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

// Get logged-in employee's attendance (today + monthly summary + ALL days of month)
router.get('/my', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;
    const month =
      req.query.month && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : currentMonthStr();

    const [todayRows] = await pool.query(
      `SELECT id, user_id, attendance_date, check_in, check_out, status, mode, remarks,
              is_late, is_early, is_approved, approved_at, notes
       FROM attendance
       WHERE user_id = ? AND attendance_date = CURDATE()
       LIMIT 1`,
      [userId]
    );

    let today = null;
    if (todayRows[0]) {
      const r = todayRows[0];
      const inTime = extractTimeHHMM(r.check_in);
      const outTime = extractTimeHHMM(r.check_out);
      const hours = inTime && outTime ? calcHoursFromTimes(inTime, outTime) : null;
      today = { ...r, in_time: inTime, out_time: outTime, hours };
    }

    const [rows] = await pool.query(
      `SELECT id, user_id, attendance_date, check_in, check_out, status, mode, remarks,
              is_late, is_early, is_approved, approved_at, notes
       FROM attendance
       WHERE user_id = ? AND DATE_FORMAT(attendance_date, '%Y-%m') = ?
       ORDER BY attendance_date ASC`,
      [userId, month]
    );

    const byDate = new Map();
    for (const r of rows) {
      const inTime = extractTimeHHMM(r.check_in);
      const outTime = extractTimeHHMM(r.check_out);
      const computed = computeAttendanceMetrics(r.status, inTime, outTime);
      byDate.set(r.attendance_date, {
        ...r,
        in_time: inTime,
        out_time: outTime,
        hours: r.status === 'Absent' ? 0 : calcHoursFromTimes(inTime, outTime),
        remarks: r.remarks || computed.remarks,
        is_late: r.is_late || computed.is_late,
        is_early: r.is_early || computed.is_early,
      });
    }

    // Build all days of the month
    const [yearStr, monStr] = month.split('-');
    const year = Number(yearStr);
    const mon = Number(monStr);
    const totalDays = getDaysInMonth(year, mon);
    const todayStr = todayDateStr();

    const days = [];
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${year}-${pad2(mon)}-${pad2(d)}`;
      if (byDate.has(dateStr)) {
        days.push(byDate.get(dateStr));
      } else {
        days.push({
          id: null,
          user_id: userId,
          attendance_date: dateStr,
          check_in: null,
          check_out: null,
          in_time: '',
          out_time: '',
          status: dateStr > todayStr ? 'Upcoming' : 'Not Marked',
          mode: null,
          remarks: dateStr > todayStr ? '-' : 'Not Marked',
          is_late: 0,
          is_early: 0,
          is_approved: 0,
          hours: null,
        });
      }
    }

    const markedRows = rows.map((r) => byDate.get(r.attendance_date));
    const summary = {
      present: markedRows.filter((r) => r.status === 'Present' || r.status === 'Late').length,
      halfDay: markedRows.filter((r) => r.status === 'Half Day').length,
      late: markedRows.filter((r) => r.is_late === 1).length,
      early: markedRows.filter((r) => r.is_early === 1).length,
      absent: markedRows.filter((r) => r.status === 'Absent').length,
      od: markedRows.filter((r) => r.status === 'OD').length,
      totalHours: Number(
        markedRows.reduce((sum, r) => sum + (r.hours || 0), 0).toFixed(2)
      ),
    };

    res.json({
      month,
      today,
      summary,
      history: days.slice().reverse(), // most recent first
      days,
    });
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
    const { notes, source } = req.body || {};
    const mode = source === 'Web Portal' ? 'Web Portal' : 'Mobile App';

    const [existing] = await pool.query(
      'SELECT id, check_in FROM attendance WHERE user_id = ? AND attendance_date = CURDATE() LIMIT 1',
      [userId]
    );

    if (existing.length > 0 && existing[0].check_in) {
      return res.status(409).json({ error: 'You have already checked in today' });
    }

    const now = new Date();
    const inTime = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    const isLate = toMinutes(inTime) > toMinutes(DEFAULT_IN_TIME) ? 1 : 0;
    const remarks = isLate ? 'Full Day, Late Attendance' : 'Full Day';

    if (existing.length === 0) {
      await pool.query(
        `INSERT INTO attendance (user_id, attendance_date, check_in, status, mode, remarks, is_late, is_early, notes)
         VALUES (?, CURDATE(), NOW(), 'Present', ?, ?, ?, 0, ?)`,
        [userId, mode, remarks, isLate, notes || null]
      );
    } else {
      await pool.query(
        `UPDATE attendance
         SET check_in = NOW(), status = 'Present', mode = ?, remarks = ?, is_late = ?, notes = COALESCE(?, notes)
         WHERE id = ?`,
        [mode, remarks, isLate, notes || null, existing[0].id]
      );
    }

    const [[record]] = await pool.query(
      `SELECT id, user_id, attendance_date, check_in, check_out, status, mode, remarks, is_late, is_early, is_approved, notes
       FROM attendance WHERE user_id = ? AND attendance_date = CURDATE() LIMIT 1`,
      [userId]
    );

    res.status(201).json({
      ...record,
      in_time: extractTimeHHMM(record.check_in),
      out_time: extractTimeHHMM(record.check_out),
    });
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
      'SELECT id, check_in, check_out, status FROM attendance WHERE user_id = ? AND attendance_date = CURDATE() LIMIT 1',
      [userId]
    );

    if (existing.length === 0 || !existing[0].check_in) {
      return res.status(400).json({ error: 'Please check in first before checking out' });
    }
    if (existing[0].check_out) {
      return res.status(409).json({ error: 'You have already checked out today' });
    }

    const inTime = extractTimeHHMM(existing[0].check_in);
    const now = new Date();
    const outTime = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    const computed = computeAttendanceMetrics('Present', inTime, outTime);

    await pool.query(
      `UPDATE attendance
       SET check_out = NOW(), status = ?, remarks = ?, is_late = ?, is_early = ?
       WHERE id = ?`,
      [computed.status, computed.remarks, computed.is_late, computed.is_early, existing[0].id]
    );

    const [[record]] = await pool.query(
      `SELECT id, user_id, attendance_date, check_in, check_out, status, mode, remarks, is_late, is_early, is_approved, notes
       FROM attendance WHERE id = ?`,
      [existing[0].id]
    );

    res.json({
      ...record,
      in_time: extractTimeHHMM(record.check_in),
      out_time: extractTimeHHMM(record.check_out),
      hours: calcHoursFromTimes(extractTimeHHMM(record.check_in), extractTimeHHMM(record.check_out)),
    });
  } catch (err) {
    console.error('Check-out error:', err);
    res.status(500).json({ error: 'Failed to check out' });
  }
});

// Admin: Get daily employee attendance sheet
router.get('/daily', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const date =
      req.query.date && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : todayDateStr();

    const [rows] = await pool.query(
      `SELECT e.id AS employee_id, e.user_id, e.emp_id, e.name, e.department, e.designation,
              a.id AS attendance_id, a.attendance_date, a.check_in, a.check_out,
              a.status AS saved_status, a.mode AS saved_mode, a.remarks AS saved_remarks,
              a.is_late AS saved_is_late, a.is_early AS saved_is_early,
              a.is_approved, a.approved_at
       FROM employees e
       INNER JOIN users u ON u.id = e.user_id
       LEFT JOIN attendance a ON a.user_id = e.user_id AND a.attendance_date = ?
       WHERE e.employment_status = 'Joined'
       ORDER BY e.name ASC`,
      [date]
    );

    const data = rows.map((r) => {
      const hasSaved = Boolean(r.attendance_id);
      const isMobileOrWeb =
        hasSaved && (r.saved_mode === 'Mobile App' || r.saved_mode === 'Web Portal');

      const inTime = hasSaved
        ? extractTimeHHMM(r.check_in) || (r.saved_status === 'Absent' ? '' : DEFAULT_IN_TIME)
        : DEFAULT_IN_TIME;
      const outTime = hasSaved
        ? extractTimeHHMM(r.check_out) || (r.saved_status === 'Absent' ? '' : DEFAULT_OUT_TIME)
        : DEFAULT_OUT_TIME;

      const rawStatus = hasSaved ? r.saved_status : 'Present';
      const uiToggle =
        rawStatus === 'Absent' ? 'Absent' : rawStatus === 'OD' ? 'OD' : 'Present';

      const computed = computeAttendanceMetrics(rawStatus, inTime, outTime);

      return {
        employee_id: r.employee_id,
        user_id: r.user_id,
        emp_id: r.emp_id,
        name: r.name,
        department: r.department || '-',
        designation: r.designation || '-',
        attendance_id: r.attendance_id || null,
        attendance_date: date,
        status: uiToggle,
        in_time: uiToggle === 'Absent' ? '' : inTime,
        out_time: uiToggle === 'Absent' ? '' : outTime,
        mode: isMobileOrWeb ? 'Mobile App' : 'Manual Entry',
        remarks: hasSaved && r.saved_remarks ? r.saved_remarks : computed.remarks,
        is_late: hasSaved ? r.saved_is_late : computed.is_late,
        is_early: hasSaved ? r.saved_is_early : computed.is_early,
        hours: computed.hours,
        is_approved: r.is_approved ? 1 : 0,
        approved_at: r.approved_at || null,
      };
    });

    res.json({ date, data });
  } catch (err) {
    console.error('Daily attendance error:', err);
    res.status(500).json({ error: 'Failed to load daily attendance' });
  }
});

// Admin: Approve and save daily attendance for all staff
router.post('/approve', authenticate, async (req, res) => {
  const { date, entries } = req.body || {};
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(entries)) {
    return res.status(400).json({ error: 'Valid date and entries array are required' });
  }

  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    for (const item of entries) {
      const userId = Number(item.user_id);
      if (!userId) continue;

      const statusInput = ['Present', 'Absent', 'OD', 'Half Day'].includes(item.status)
        ? item.status
        : 'Present';
      const inTime = statusInput === 'Absent' ? '' : item.in_time || DEFAULT_IN_TIME;
      const outTime = statusInput === 'Absent' ? '' : item.out_time || DEFAULT_OUT_TIME;

      const computed = computeAttendanceMetrics(statusInput, inTime, outTime);
      const checkInVal = inTime ? `${date} ${inTime}:00` : null;
      const checkOutVal = outTime ? `${date} ${outTime}:00` : null;
      const modeVal =
        item.mode === 'Mobile App' || item.mode === 'Web Portal'
          ? item.mode
          : 'Manual Entry';
      const finalRemarks = item.remarks ? String(item.remarks).trim() : computed.remarks;

      await conn.query(
        `INSERT INTO attendance
         (user_id, attendance_date, check_in, check_out, status, mode, remarks, is_late, is_early, is_approved, approved_by, approved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, NOW())
         ON DUPLICATE KEY UPDATE
           check_in = VALUES(check_in),
           check_out = VALUES(check_out),
           status = VALUES(status),
           mode = VALUES(mode),
           remarks = VALUES(remarks),
           is_late = VALUES(is_late),
           is_early = VALUES(is_early),
           is_approved = 1,
           approved_by = VALUES(approved_by),
           approved_at = NOW()`,
        [
          userId,
          date,
          checkInVal,
          checkOutVal,
          computed.status,
          modeVal,
          finalRemarks,
          computed.is_late,
          computed.is_early,
          req.user.id,
        ]
      );

      await createNotification(
        {
          userId,
          type: 'attendance_approved',
          title: 'Attendance Approved',
          message: `Your attendance for ${date} has been approved (${computed.status} - ${finalRemarks}).`,
        },
        conn
      );
    }

    await conn.commit();
    res.json({ success: true, date, count: entries.length });
  } catch (err) {
    await conn.rollback();
    console.error('Approve attendance error:', err);
    res.status(500).json({ error: 'Failed to approve attendance' });
  } finally {
    conn.release();
  }
});

// Admin: Monthly matrix view
router.get('/monthly', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const month =
      req.query.month && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : currentMonthStr();

    const [yearStr, monStr] = month.split('-');
    const year = Number(yearStr);
    const mon = Number(monStr);
    const totalDays = getDaysInMonth(year, mon);

    const [employees] = await pool.query(
      `SELECT e.id AS employee_id, e.user_id, e.emp_id, e.name, e.department
       FROM employees e
       INNER JOIN users u ON u.id = e.user_id
       WHERE e.employment_status = 'Joined'
       ORDER BY e.name ASC`
    );

    const [attRows] = await pool.query(
      `SELECT user_id, attendance_date, status, is_late, is_early, remarks
       FROM attendance
       WHERE DATE_FORMAT(attendance_date, '%Y-%m') = ?`,
      [month]
    );

    const attMap = new Map();
    for (const r of attRows) {
      if (!attMap.has(r.user_id)) attMap.set(r.user_id, new Map());
      const dayNum = Number(String(r.attendance_date).slice(8, 10));
      attMap.get(r.user_id).set(dayNum, r);
    }

    const matrix = employees.map((emp) => {
      const userDays = attMap.get(emp.user_id) || new Map();
      const days = {};
      let presentDays = 0;
      let absentDays = 0;
      let odDays = 0;
      let lateDays = 0;
      let earlyDays = 0;

      for (let d = 1; d <= totalDays; d++) {
        const rec = userDays.get(d);
        if (!rec) {
          days[d] = '';
          continue;
        }
        if (rec.status === 'Absent') {
          days[d] = 'Ab';
          absentDays++;
        } else if (rec.status === 'OD') {
          days[d] = 'OD';
          odDays++;
        } else {
          days[d] = 'P';
          presentDays++;
        }
        if (rec.is_late === 1) lateDays++;
        if (rec.is_early === 1) earlyDays++;
      }

      return {
        employee_id: emp.employee_id,
        user_id: emp.user_id,
        emp_id: emp.emp_id,
        name: emp.name,
        department: emp.department || '-',
        days,
        present_days: presentDays,
        absent_days: absentDays,
        od_days: odDays,
        late_days: lateDays,
        early_days: earlyDays,
      };
    });

    res.json({
      month,
      daysInMonth: totalDays,
      data: matrix,
    });
  } catch (err) {
    console.error('Monthly attendance error:', err);
    res.status(500).json({ error: 'Failed to load monthly attendance' });
  }
});

module.exports = router;
