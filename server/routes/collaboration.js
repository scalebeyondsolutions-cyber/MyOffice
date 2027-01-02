import express from 'express';
import { getPool, query } from '../db/pool.js';
import { authenticate, requireCompanyUser } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate, requireCompanyUser);

// =====================================================================
// TEAM MANAGEMENT (Auto-creates & syncs Team Group Chat)
// =====================================================================
router.get('/teams', async (req, res) => {
  try {
    const rows = await query(
      `SELECT t.id, t.name, t.description, t.is_active,
              COUNT(tm.employee_id) AS member_count
       FROM teams t
       LEFT JOIN team_members tm ON tm.team_id = t.id
       WHERE t.company_id = ?
       GROUP BY t.id
       ORDER BY t.id DESC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load teams' });
  }
});

router.post('/teams', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const { name, description = '', is_active = 1 } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: 'Team name is required' });

    await conn.beginTransaction();
    const [teamRes] = await conn.execute(
      `INSERT INTO teams (company_id, name, description, is_active) VALUES (?, ?, ?, ?)`,
      [req.companyId, name.trim(), description.trim(), is_active ? 1 : 0]
    );
    const teamId = teamRes.insertId;

    // Auto-create a group chat for this team
    const [chatRes] = await conn.execute(
      `INSERT INTO chat_threads (company_id, team_id, is_group, name, created_by_user_id)
       VALUES (?, ?, 1, ?, ?)`,
      [req.companyId, teamId, name.trim(), req.user.id]
    );
    await conn.execute(
      `INSERT IGNORE INTO chat_participants (company_id, thread_id, user_id) VALUES (?, ?, ?)`,
      [req.companyId, chatRes.insertId, req.user.id]
    );

    await conn.commit();
    res.status(201).json({ id: teamId, message: 'Team and group chat created successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to create team' });
  } finally {
    conn.release();
  }
});

router.put('/teams/:id', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const teamId = Number(req.params.id);
    const { name, description = '', is_active = 1 } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: 'Team name is required' });

    await conn.beginTransaction();
    await conn.execute(
      `UPDATE teams SET name=?, description=?, is_active=? WHERE id=? AND company_id=?`,
      [name.trim(), description.trim(), is_active ? 1 : 0, teamId, req.companyId]
    );
    // Keep group chat name in sync with team name
    await conn.execute(
      `UPDATE chat_threads SET name=? WHERE team_id=? AND company_id=?`,
      [name.trim(), teamId, req.companyId]
    );
    await conn.commit();
    res.json({ message: 'Team updated successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to update team' });
  } finally {
    conn.release();
  }
});

router.get('/teams/:id/members', async (req, res) => {
  try {
    const teamId = Number(req.params.id);
    const employees = await query(
      `SELECT id, emp_id, name, designation, department, user_id
       FROM employees WHERE company_id = ? AND is_active = 1 ORDER BY name ASC`,
      [req.companyId]
    );
    const assigned = await query(
      `SELECT employee_id FROM team_members WHERE team_id = ? AND company_id = ?`,
      [teamId, req.companyId]
    );
    res.json({ employees, assignedEmployeeIds: assigned.map((a) => a.employee_id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load team members' });
  }
});

router.put('/teams/:id/members', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const teamId = Number(req.params.id);
    const employeeIds = Array.isArray(req.body?.employeeIds) ? req.body.employeeIds.map(Number).filter(Boolean) : [];

    const [teamRows] = await conn.execute(
      `SELECT id, name FROM teams WHERE id = ? AND company_id = ? LIMIT 1`,
      [teamId, req.companyId]
    );
    if (!teamRows.length) return res.status(404).json({ message: 'Team not found' });

    await conn.beginTransaction();
    await conn.execute(`DELETE FROM team_members WHERE team_id = ? AND company_id = ?`, [teamId, req.companyId]);
    for (const eid of employeeIds) {
      await conn.execute(
        `INSERT IGNORE INTO team_members (company_id, team_id, employee_id) VALUES (?, ?, ?)`,
        [req.companyId, teamId, eid]
      );
    }

    // Ensure group chat exists and sync participants with team members' linked user accounts
    let [chatRows] = await conn.execute(
      `SELECT id FROM chat_threads WHERE team_id = ? AND company_id = ? LIMIT 1`,
      [teamId, req.companyId]
    );
    let threadId;
    if (chatRows.length) {
      threadId = chatRows[0].id;
    } else {
      const [cRes] = await conn.execute(
        `INSERT INTO chat_threads (company_id, team_id, is_group, name, created_by_user_id)
         VALUES (?, ?, 1, ?, ?)`,
        [req.companyId, teamId, teamRows[0].name, req.user.id]
      );
      threadId = cRes.insertId;
    }

    await conn.execute(`DELETE FROM chat_participants WHERE thread_id = ? AND company_id = ?`, [threadId, req.companyId]);
    await conn.execute(
      `INSERT IGNORE INTO chat_participants (company_id, thread_id, user_id) VALUES (?, ?, ?)`,
      [req.companyId, threadId, req.user.id]
    );

    if (employeeIds.length > 0) {
      const placeholders = employeeIds.map(() => '?').join(',');
      const [empUsers] = await conn.execute(
        `SELECT user_id FROM employees WHERE id IN (${placeholders}) AND company_id = ? AND user_id IS NOT NULL`,
        [...employeeIds, req.companyId]
      );
      for (const eu of empUsers) {
        await conn.execute(
          `INSERT IGNORE INTO chat_participants (company_id, thread_id, user_id) VALUES (?, ?, ?)`,
          [req.companyId, threadId, eu.user_id]
        );
      }
    }

    await conn.commit();
    res.json({ message: 'Team members and group chat updated successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to update team members' });
  } finally {
    conn.release();
  }
});

router.delete('/teams/:id', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const teamId = Number(req.params.id);
    const [teamRows] = await conn.execute(
      `SELECT id FROM teams WHERE id = ? AND company_id = ? LIMIT 1`,
      [teamId, req.companyId]
    );
    if (!teamRows.length) return res.status(404).json({ message: 'Team not found' });

    await conn.beginTransaction();

    // Remove associated group chat(s), participants, and messages
    const [chatRows] = await conn.execute(
      `SELECT id FROM chat_threads WHERE team_id = ? AND company_id = ?`,
      [teamId, req.companyId]
    );
    for (const c of chatRows) {
      await conn.execute(`DELETE FROM chat_messages WHERE thread_id = ? AND company_id = ?`, [c.id, req.companyId]);
      await conn.execute(`DELETE FROM chat_participants WHERE thread_id = ? AND company_id = ?`, [c.id, req.companyId]);
      await conn.execute(`DELETE FROM chat_threads WHERE id = ? AND company_id = ?`, [c.id, req.companyId]);
    }

    await conn.execute(`DELETE FROM team_members WHERE team_id = ? AND company_id = ?`, [teamId, req.companyId]);
    await conn.execute(`DELETE FROM teams WHERE id = ? AND company_id = ?`, [teamId, req.companyId]);

    await conn.commit();
    res.json({ message: 'Team and its group chat deleted successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to delete team' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// WHATSAPP-STYLE MESSAGES
// =====================================================================
router.get('/chat/users', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, username, full_name, email, profile_image
       FROM users WHERE company_id = ? AND is_active = 1 AND id != ?
       ORDER BY full_name ASC, username ASC`,
      [req.companyId, req.user.id]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load users for chat' });
  }
});

router.get('/chat/threads', async (req, res) => {
  try {
    const threads = await query(
      `SELECT ct.id, ct.team_id, ct.is_group, ct.name, ct.updated_at,
              (SELECT body FROM chat_messages cm WHERE cm.thread_id = ct.id ORDER BY cm.id DESC LIMIT 1) AS last_message,
              (SELECT created_at FROM chat_messages cm WHERE cm.thread_id = ct.id ORDER BY cm.id DESC LIMIT 1) AS last_message_at
       FROM chat_threads ct
       JOIN chat_participants cp ON cp.thread_id = ct.id
       WHERE ct.company_id = ? AND cp.user_id = ?
       ORDER BY COALESCE(last_message_at, ct.updated_at) DESC, ct.id DESC`,
      [req.companyId, req.user.id]
    );

    // Resolve display name for 1-on-1 chats
    const enriched = [];
    for (const t of threads) {
      let displayName = t.name;
      if (!t.is_group) {
        const others = await query(
          `SELECT u.full_name, u.username, u.profile_image
           FROM chat_participants cp
           JOIN users u ON u.id = cp.user_id
           WHERE cp.thread_id = ? AND cp.user_id != ? LIMIT 1`,
          [t.id, req.user.id]
        );
        if (others.length) {
          displayName = others[0].full_name || others[0].username;
        }
      }
      enriched.push({
        ...t,
        is_group: Boolean(t.is_group),
        display_name: displayName || 'Chat',
      });
    }

    res.json({ data: enriched });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load chats' });
  }
});

router.post('/chat/threads', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const { recipient_user_id } = req.body || {};
    const targetId = Number(recipient_user_id);
    if (!targetId || targetId === req.user.id) {
      return res.status(400).json({ message: 'Please select a valid user to chat with' });
    }

    // Reuse existing 1-on-1 chat if already started
    const [existing] = await conn.execute(
      `SELECT ct.id
       FROM chat_threads ct
       JOIN chat_participants p1 ON p1.thread_id = ct.id AND p1.user_id = ?
       JOIN chat_participants p2 ON p2.thread_id = ct.id AND p2.user_id = ?
       WHERE ct.company_id = ? AND ct.is_group = 0
       LIMIT 1`,
      [req.user.id, targetId, req.companyId]
    );
    if (existing.length) {
      return res.json({ id: existing[0].id, existing: true });
    }

    await conn.beginTransaction();
    const [cRes] = await conn.execute(
      `INSERT INTO chat_threads (company_id, team_id, is_group, name, created_by_user_id)
       VALUES (?, NULL, 0, '', ?)`,
      [req.companyId, req.user.id]
    );
    const threadId = cRes.insertId;
    await conn.execute(
      `INSERT IGNORE INTO chat_participants (company_id, thread_id, user_id) VALUES (?, ?, ?)`,
      [req.companyId, threadId, req.user.id]
    );
    await conn.execute(
      `INSERT IGNORE INTO chat_participants (company_id, thread_id, user_id) VALUES (?, ?, ?)`,
      [req.companyId, threadId, targetId]
    );
    await conn.commit();
    res.status(201).json({ id: threadId, existing: false });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to start chat' });
  } finally {
    conn.release();
  }
});

router.get('/chat/threads/:id/messages', async (req, res) => {
  try {
    const threadId = Number(req.params.id);
    const access = await query(
      `SELECT 1 FROM chat_participants WHERE thread_id = ? AND user_id = ? AND company_id = ? LIMIT 1`,
      [threadId, req.user.id, req.companyId]
    );
    if (!access.length) return res.status(403).json({ message: 'Access denied to this chat' });

    const messages = await query(
      `SELECT m.id, m.sender_user_id, m.body, m.created_at,
              COALESCE(u.full_name, u.username) AS sender_name
       FROM chat_messages m
       LEFT JOIN users u ON u.id = m.sender_user_id
       WHERE m.thread_id = ? AND m.company_id = ?
       ORDER BY m.id ASC`,
      [threadId, req.companyId]
    );
    res.json({ data: messages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load messages' });
  }
});

router.post('/chat/threads/:id/messages', async (req, res) => {
  try {
    const threadId = Number(req.params.id);
    const body = (req.body?.body || '').trim();
    if (!body) return res.status(400).json({ message: 'Message cannot be empty' });

    const access = await query(
      `SELECT 1 FROM chat_participants WHERE thread_id = ? AND user_id = ? AND company_id = ? LIMIT 1`,
      [threadId, req.user.id, req.companyId]
    );
    if (!access.length) return res.status(403).json({ message: 'Access denied to this chat' });

    const result = await query(
      `INSERT INTO chat_messages (company_id, thread_id, sender_user_id, body) VALUES (?, ?, ?, ?)`,
      [req.companyId, threadId, req.user.id, body]
    );
    await query(`UPDATE chat_threads SET updated_at = NOW() WHERE id = ?`, [threadId]);
    res.status(201).json({ id: result.insertId, message: 'Message sent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to send message' });
  }
});

// =====================================================================
// TARGET MANAGEMENT (Yearly + 12-Month Breakdown)
// =====================================================================
router.get('/targets', async (req, res) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    const employees = await query(
      `SELECT id AS employee_id, emp_id, name, designation, department
       FROM employees WHERE company_id = ? AND is_active = 1 ORDER BY name ASC`,
      [req.companyId]
    );
    const targets = await query(
      `SELECT employee_id, target_month, target_amount, achieved_amount
       FROM employee_targets WHERE company_id = ? AND target_year = ?`,
      [req.companyId, year]
    );

    const byEmp = new Map();
    for (const t of targets) {
      if (!byEmp.has(t.employee_id)) byEmp.set(t.employee_id, []);
      byEmp.get(t.employee_id).push(t);
    }

    const rows = employees.map((emp) => {
      const list = byEmp.get(emp.employee_id) || [];
      const yearly_target = list.reduce((s, x) => s + Number(x.target_amount || 0), 0);
      const yearly_achieved = list.reduce((s, x) => s + Number(x.achieved_amount || 0), 0);
      const cur = list.find((x) => Number(x.target_month) === currentMonth);
      return {
        ...emp,
        year,
        yearly_target,
        yearly_achieved,
        monthly_target: Number(cur?.target_amount || 0),
        monthly_achieved: Number(cur?.achieved_amount || 0),
      };
    });

    res.json({ year, currentMonth, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load targets' });
  }
});

router.get('/targets/:employeeId', async (req, res) => {
  try {
    const employeeId = Number(req.params.employeeId);
    const year = Number(req.query.year) || new Date().getFullYear();
    const empRows = await query(
      `SELECT id, emp_id, name, designation, department, email, mobile
       FROM employees WHERE id = ? AND company_id = ? LIMIT 1`,
      [employeeId, req.companyId]
    );
    if (!empRows.length) return res.status(404).json({ message: 'Employee not found' });

    const existing = await query(
      `SELECT target_month, target_amount, achieved_amount
       FROM employee_targets WHERE company_id = ? AND employee_id = ? AND target_year = ?`,
      [req.companyId, employeeId, year]
    );
    const map = new Map(existing.map((e) => [Number(e.target_month), e]));

    const months = [];
    for (let m = 1; m <= 12; m++) {
      const rec = map.get(m);
      months.push({
        month: m,
        target_amount: Number(rec?.target_amount || 0),
        achieved_amount: Number(rec?.achieved_amount || 0),
      });
    }

    res.json({ employee: empRows[0], year, months });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load employee targets' });
  }
});

router.put('/targets/:employeeId', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const employeeId = Number(req.params.employeeId);
    const year = Number(req.body?.year) || new Date().getFullYear();
    const months = Array.isArray(req.body?.months) ? req.body.months : [];

    await conn.beginTransaction();
    for (const item of months) {
      const m = Number(item.month);
      if (m < 1 || m > 12) continue;
      const targetAmt = Number(item.target_amount) || 0;
      const achievedAmt = Number(item.achieved_amount) || 0;
      await conn.execute(
        `INSERT INTO employee_targets (company_id, employee_id, target_year, target_month, target_amount, achieved_amount)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           target_amount=VALUES(target_amount),
           achieved_amount=VALUES(achieved_amount)`,
        [req.companyId, employeeId, year, m, targetAmt.toFixed(2), achievedAmt.toFixed(2)]
      );
    }
    await conn.commit();
    res.json({ message: 'Employee targets saved successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to save employee targets' });
  } finally {
    conn.release();
  }
});

export default router;
