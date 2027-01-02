import express from 'express';
import bcrypt from 'bcryptjs';
import { getPool, query } from '../db/pool.js';
import { authenticate, requireCompanyUser } from '../middleware/auth.js';
import { getPagination } from '../utils/pagination.js';

const router = express.Router();
router.use(authenticate, requireCompanyUser);

// =====================================================================
// DASHBOARD SUMMARY (strictly company-scoped)
// =====================================================================
router.get('/dashboard', async (req, res) => {
  try {
    const cid = req.companyId;
    const [[users]] = await getPool().execute(`SELECT COUNT(*) AS total FROM users WHERE company_id = ?`, [cid]);
    const [[employees]] = await getPool().execute(`SELECT COUNT(*) AS total FROM employees WHERE company_id = ?`, [cid]);
    const [[roles]] = await getPool().execute(`SELECT COUNT(*) AS total FROM roles WHERE company_id = ?`, [cid]);
    const [[holidays]] = await getPool().execute(`SELECT COUNT(*) AS total FROM holidays WHERE company_id = ?`, [cid]);
    const [[events]] = await getPool().execute(`SELECT COUNT(*) AS total FROM events WHERE company_id = ?`, [cid]);
    res.json({
      users: Number(users.total),
      employees: Number(employees.total),
      roles: Number(roles.total),
      holidays: Number(holidays.total),
      events: Number(events.total),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch dashboard summary' });
  }
});

// =====================================================================
// ROLES & MANAGE ROLE PAGES
// =====================================================================
router.get('/roles', async (req, res) => {
  try {
    const rows = await query(
      `SELECT r.id, r.name, r.description, r.is_active, r.landing_page_id,
              lp.sub_menu AS landing_page_name,
              COUNT(rp.page_id) AS page_count
       FROM roles r
       LEFT JOIN role_pages rp ON rp.role_id = r.id
       LEFT JOIN pages lp ON lp.id = r.landing_page_id
       WHERE r.company_id = ? AND r.is_superadmin = 0
       GROUP BY r.id
       ORDER BY r.id ASC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load roles' });
  }
});

router.post('/roles', async (req, res) => {
  try {
    const { name, description = '', is_active = 1 } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: 'Role name is required' });
    const result = await query(
      `INSERT INTO roles (company_id, name, description, is_superadmin, is_active) VALUES (?, ?, ?, 0, ?)`,
      [req.companyId, name.trim(), description.trim(), is_active ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, name: name.trim(), description: description.trim() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create role' });
  }
});

router.put('/roles/:id', async (req, res) => {
  try {
    const { name, description = '', is_active = 1 } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: 'Role name is required' });
    await query(
      `UPDATE roles SET name = ?, description = ?, is_active = ? WHERE id = ? AND company_id = ?`,
      [name.trim(), description.trim(), is_active ? 1 : 0, req.params.id, req.companyId]
    );
    res.json({ message: 'Role updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update role' });
  }
});

router.get('/roles/:id/pages', async (req, res) => {
  try {
    // Only return pages belonging to modules assigned to THIS company
    const companyPages = await query(
      `SELECT DISTINCT p.id, p.main_menu, p.sub_menu, p.page_key, p.route_path, p.menu_order, p.sub_order
       FROM pages p
       JOIN module_pages mp ON mp.page_id = p.id
       JOIN company_modules cm ON cm.module_id = mp.module_id
       WHERE cm.company_id = ? AND p.is_active = 1
       ORDER BY p.menu_order ASC, p.sub_order ASC`,
      [req.companyId]
    );

    const roleCheck = await query(
      `SELECT id, landing_page_id FROM roles WHERE id = ? AND company_id = ? LIMIT 1`,
      [req.params.id, req.companyId]
    );
    if (!roleCheck.length) return res.status(404).json({ message: 'Role not found' });

    const assigned = await query(`SELECT page_id FROM role_pages WHERE role_id = ?`, [req.params.id]);
    res.json({
      pages: companyPages,
      assignedPageIds: assigned.map((a) => a.page_id),
      landingPageId: roleCheck[0].landing_page_id || '',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load role pages' });
  }
});

router.put('/roles/:id/pages', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const roleId = Number(req.params.id);
    const [roleCheck] = await conn.execute(
      `SELECT id FROM roles WHERE id = ? AND company_id = ? LIMIT 1`,
      [roleId, req.companyId]
    );
    if (!roleCheck.length) return res.status(404).json({ message: 'Role not found' });

    const pageIds = Array.isArray(req.body?.pageIds) ? req.body.pageIds.map(Number).filter(Boolean) : [];
    const landingPageId = req.body?.landingPageId ? Number(req.body.landingPageId) : null;
    await conn.beginTransaction();
    await conn.execute(`DELETE FROM role_pages WHERE role_id = ?`, [roleId]);
    for (const pid of pageIds) {
      await conn.execute(`INSERT IGNORE INTO role_pages (role_id, page_id) VALUES (?, ?)`, [roleId, pid]);
    }
    const validLanding = landingPageId && pageIds.includes(landingPageId) ? landingPageId : null;
    await conn.execute(`UPDATE roles SET landing_page_id = ? WHERE id = ? AND company_id = ?`, [validLanding, roleId, req.companyId]);
    await conn.commit();
    res.json({ message: 'Role permissions updated successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to update role permissions' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// USERS (strictly company-scoped)
// =====================================================================
router.get('/users', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const roleId = req.query.role_id ? Number(req.query.role_id) : null;

    const conditions = ['u.company_id = ?'];
    const params = [req.companyId];
    if (search) {
      conditions.push('(u.username LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (roleId) {
      conditions.push('u.role_id = ?');
      params.push(roleId);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;

    const countRows = await query(`SELECT COUNT(*) AS total FROM users u ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT u.id, u.username, u.full_name, u.email, u.role_id, r.name AS role_name, u.is_active
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       ${where}
       ORDER BY u.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load users' });
  }
});

router.post('/users', async (req, res) => {
  try {
    const { username, full_name = '', email = '', password, role_id, is_active = 1 } = req.body || {};
    if (!username?.trim() || !password || !role_id) {
      return res.status(400).json({ message: 'Username, password, and role are required' });
    }
    const roleCheck = await query(`SELECT id FROM roles WHERE id = ? AND company_id = ? LIMIT 1`, [role_id, req.companyId]);
    if (!roleCheck.length) return res.status(400).json({ message: 'Invalid role for this company' });

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (organization_id, company_id, role_id, username, email, password_hash, full_name, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.organization_id, req.companyId, Number(role_id), username.trim(), email.trim(), passwordHash, full_name.trim(), is_active ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, message: 'User created successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Username already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to create user' });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const { username, full_name = '', email = '', password, role_id, is_active = 1 } = req.body || {};
    if (!username?.trim() || !role_id) {
      return res.status(400).json({ message: 'Username and role are required' });
    }
    const roleCheck = await query(`SELECT id FROM roles WHERE id = ? AND company_id = ? LIMIT 1`, [role_id, req.companyId]);
    if (!roleCheck.length) return res.status(400).json({ message: 'Invalid role for this company' });

    if (password && password.trim().length > 0) {
      const passwordHash = await bcrypt.hash(password, 10);
      await query(
        `UPDATE users SET username=?, full_name=?, email=?, role_id=?, password_hash=?, is_active=?
         WHERE id=? AND company_id=?`,
        [username.trim(), full_name.trim(), email.trim(), Number(role_id), passwordHash, is_active ? 1 : 0, req.params.id, req.companyId]
      );
    } else {
      await query(
        `UPDATE users SET username=?, full_name=?, email=?, role_id=?, is_active=?
         WHERE id=? AND company_id=?`,
        [username.trim(), full_name.trim(), email.trim(), Number(role_id), is_active ? 1 : 0, req.params.id, req.companyId]
      );
    }
    res.json({ message: 'User updated successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Username already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to update user' });
  }
});

// =====================================================================
// MASTER DATA & VALUES
// =====================================================================
router.get('/master-data', async (req, res) => {
  try {
    const rows = await query(
      `SELECT md.id, md.name, md.description, md.is_active,
              COUNT(mdv.id) AS value_count
       FROM master_data md
       LEFT JOIN master_data_values mdv ON mdv.master_data_id = md.id
       WHERE md.company_id = ?
       GROUP BY md.id
       ORDER BY md.id ASC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load master data' });
  }
});

router.post('/master-data', async (req, res) => {
  try {
    const { name, description = '', is_active = 1 } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: 'Master Data name is required' });
    const result = await query(
      `INSERT INTO master_data (company_id, name, description, is_active) VALUES (?, ?, ?, ?)`,
      [req.companyId, name.trim(), description.trim(), is_active ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, name: name.trim(), description: description.trim() });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Master Data already exists' });
    console.error(err);
    res.status(500).json({ message: 'Failed to create master data' });
  }
});

router.put('/master-data/:id', async (req, res) => {
  try {
    const { name, description = '', is_active = 1 } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: 'Master Data name is required' });
    await query(
      `UPDATE master_data SET name=?, description=?, is_active=? WHERE id=? AND company_id=?`,
      [name.trim(), description.trim(), is_active ? 1 : 0, req.params.id, req.companyId]
    );
    res.json({ message: 'Master Data updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update master data' });
  }
});

router.get('/master-data/:id/values', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, master_data_id, value_code, value_name, sequence_order, is_active
       FROM master_data_values
       WHERE master_data_id = ? AND company_id = ?
       ORDER BY sequence_order ASC, id ASC`,
      [req.params.id, req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load master data values' });
  }
});

router.get('/master-data-by-name/:name/values', async (req, res) => {
  try {
    const rows = await query(
      `SELECT mdv.id, mdv.value_code, mdv.value_name, mdv.sequence_order
       FROM master_data_values mdv
       JOIN master_data md ON md.id = mdv.master_data_id
       WHERE md.company_id = ? AND LOWER(md.name) = LOWER(?) AND mdv.is_active = 1
       ORDER BY mdv.sequence_order ASC, mdv.id ASC`,
      [req.companyId, req.params.name]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load values' });
  }
});

router.post('/master-data/:id/values', async (req, res) => {
  try {
    const { value_code, value_name, sequence_order = 0, is_active = 1 } = req.body || {};
    if (!value_code?.trim() || !value_name?.trim()) {
      return res.status(400).json({ message: 'Value code and value name are required' });
    }
    const result = await query(
      `INSERT INTO master_data_values (company_id, master_data_id, value_code, value_name, sequence_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.companyId, Number(req.params.id), value_code.trim(), value_name.trim(), Number(sequence_order) || 0, is_active ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, message: 'Value added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to add value' });
  }
});

router.put('/master-data/values/:valueId', async (req, res) => {
  try {
    const { value_code, value_name, sequence_order = 0, is_active = 1 } = req.body || {};
    if (!value_code?.trim() || !value_name?.trim()) {
      return res.status(400).json({ message: 'Value code and value name are required' });
    }
    await query(
      `UPDATE master_data_values SET value_code=?, value_name=?, sequence_order=?, is_active=?
       WHERE id=? AND company_id=?`,
      [value_code.trim(), value_name.trim(), Number(sequence_order) || 0, is_active ? 1 : 0, req.params.valueId, req.companyId]
    );
    res.json({ message: 'Value updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update value' });
  }
});

// =====================================================================
// HOLIDAYS
// =====================================================================
router.get('/holidays', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search ? `WHERE company_id = ? AND (name LIKE ? OR code LIKE ?)` : `WHERE company_id = ?`;
    const params = search ? [req.companyId, `%${search}%`, `%${search}%`] : [req.companyId];
    const countRows = await query(`SELECT COUNT(*) AS total FROM holidays ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT id, code, name, holiday_date, is_active
       FROM holidays ${where} ORDER BY holiday_date DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch holidays' });
  }
});

router.post('/holidays', async (req, res) => {
  try {
    const { code, name, holiday_date, is_active = 1 } = req.body || {};
    if (!code?.trim() || !name?.trim() || !holiday_date) {
      return res.status(400).json({ message: 'Code, holiday name, and date are required' });
    }
    const result = await query(
      `INSERT INTO holidays (company_id, code, name, holiday_date, is_active) VALUES (?, ?, ?, ?, ?)`,
      [req.companyId, code.trim(), name.trim(), holiday_date, is_active ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, message: 'Holiday created' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create holiday' });
  }
});

router.put('/holidays/:id', async (req, res) => {
  try {
    const { code, name, holiday_date, is_active = 1 } = req.body || {};
    if (!code?.trim() || !name?.trim() || !holiday_date) {
      return res.status(400).json({ message: 'Code, holiday name, and date are required' });
    }
    await query(
      `UPDATE holidays SET code=?, name=?, holiday_date=?, is_active=? WHERE id=? AND company_id=?`,
      [code.trim(), name.trim(), holiday_date, is_active ? 1 : 0, req.params.id, req.companyId]
    );
    res.json({ message: 'Holiday updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update holiday' });
  }
});

// =====================================================================
// EVENTS
// =====================================================================
router.get('/events', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search ? `WHERE company_id = ? AND (name LIKE ? OR code LIKE ?)` : `WHERE company_id = ?`;
    const params = search ? [req.companyId, `%${search}%`, `%${search}%`] : [req.companyId];
    const countRows = await query(`SELECT COUNT(*) AS total FROM events ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT id, code, name, from_date, to_date, is_active
       FROM events ${where} ORDER BY from_date DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch events' });
  }
});

router.post('/events', async (req, res) => {
  try {
    const { code, name, from_date, to_date, is_active = 1 } = req.body || {};
    if (!code?.trim() || !name?.trim() || !from_date || !to_date) {
      return res.status(400).json({ message: 'Code, event name, from date, and to date are required' });
    }
    const result = await query(
      `INSERT INTO events (company_id, code, name, from_date, to_date, is_active) VALUES (?, ?, ?, ?, ?, ?)`,
      [req.companyId, code.trim(), name.trim(), from_date, to_date, is_active ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, message: 'Event created' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create event' });
  }
});

router.put('/events/:id', async (req, res) => {
  try {
    const { code, name, from_date, to_date, is_active = 1 } = req.body || {};
    if (!code?.trim() || !name?.trim() || !from_date || !to_date) {
      return res.status(400).json({ message: 'Code, event name, from date, and to date are required' });
    }
    await query(
      `UPDATE events SET code=?, name=?, from_date=?, to_date=?, is_active=? WHERE id=? AND company_id=?`,
      [code.trim(), name.trim(), from_date, to_date, is_active ? 1 : 0, req.params.id, req.companyId]
    );
    res.json({ message: 'Event updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update event' });
  }
});

// =====================================================================
// APP SETTINGS
// =====================================================================
router.get('/app-settings', async (req, res) => {
  try {
    const rows = await query(`SELECT * FROM app_settings WHERE company_id = ? LIMIT 1`, [req.companyId]);
    res.json({ data: rows[0] || { company_id: req.companyId } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load app settings' });
  }
});

router.put('/app-settings', async (req, res) => {
  try {
    const b = req.body || {};
    await query(
      `INSERT INTO app_settings (
        company_id, company_name, description, address, city, pincode, gst_no, msme_no, logo,
        email_id, email_password, whatsapp_config_url, instagram_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        company_name=VALUES(company_name),
        description=VALUES(description),
        address=VALUES(address),
        city=VALUES(city),
        pincode=VALUES(pincode),
        gst_no=VALUES(gst_no),
        msme_no=VALUES(msme_no),
        logo=VALUES(logo),
        email_id=VALUES(email_id),
        email_password=VALUES(email_password),
        whatsapp_config_url=VALUES(whatsapp_config_url),
        instagram_url=VALUES(instagram_url)`,
      [
        req.companyId, b.company_name || '', b.description || '', b.address || '',
        b.city || '', b.pincode || '', b.gst_no || '', b.msme_no || '', b.logo || null,
        b.email_id || '', b.email_password || '', b.whatsapp_config_url || '', b.instagram_url || '',
      ]
    );
    res.json({ message: 'App settings saved successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to save app settings' });
  }
});

// =====================================================================
// EMPLOYEES & EDUCATION
// =====================================================================
router.get('/employees', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search
      ? `WHERE company_id = ? AND (name LIKE ? OR emp_id LIKE ? OR email LIKE ?)`
      : `WHERE company_id = ?`;
    const params = search ? [req.companyId, `%${search}%`, `%${search}%`, `%${search}%`] : [req.companyId];
    const countRows = await query(`SELECT COUNT(*) AS total FROM employees ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT id, emp_id, name, designation, department, email, mobile, employment_type, employment_status, image
       FROM employees ${where} ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch employees' });
  }
});

router.get('/employees/:id', async (req, res) => {
  try {
    const rows = await query(
      `SELECT * FROM employees WHERE id = ? AND company_id = ? LIMIT 1`,
      [req.params.id, req.companyId]
    );
    if (!rows.length) return res.status(404).json({ message: 'Employee not found' });
    const education = await query(
      `SELECT id, employee_id, degree, completion_year, percentage, college
       FROM employee_education WHERE employee_id = ? AND company_id = ? ORDER BY id DESC`,
      [req.params.id, req.companyId]
    );
    const mgrRows = await query(
      `SELECT manager_employee_id FROM employee_reporting_managers
       WHERE employee_id = ? AND company_id = ?`,
      [req.params.id, req.companyId]
    );
    res.json({
      employee: {
        ...rows[0],
        is_reporting_manager: Boolean(rows[0].is_reporting_manager),
        reporting_manager_ids: mgrRows.map((m) => m.manager_employee_id),
      },
      education,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch employee details' });
  }
});

router.post('/employees', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const b = req.body || {};
    if (!b.name?.trim() || !b.emp_id?.trim() || !b.email?.trim()) {
      return res.status(400).json({ message: 'Name, Employee ID, and Email are required' });
    }
    if (b.password && b.password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    await conn.beginTransaction();

    let linkedUserId = null;
    if (b.password && b.employee_role_id) {
      const passwordHash = await bcrypt.hash(b.password, 10);
      const [userRes] = await conn.execute(
        `INSERT INTO users (organization_id, company_id, role_id, username, email, password_hash, full_name, profile_image, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [req.user.organization_id, req.companyId, Number(b.employee_role_id), b.email.trim(), b.email.trim(), passwordHash, b.name.trim(), b.image || null]
      );
      linkedUserId = userRes.insertId;
    }

    const [empRes] = await conn.execute(
      `INSERT INTO employees (
        company_id, user_id, emp_id, name, mobile, employee_role_id, designation, department,
        dob, address, joining_date, employment_type, employment_status, email, image, is_reporting_manager, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        req.companyId, linkedUserId, b.emp_id.trim(), b.name.trim(), b.mobile || '',
        b.employee_role_id ? Number(b.employee_role_id) : null,
        b.designation || '', b.department || '', b.dob || null, b.address || '',
        b.joining_date || null, b.employment_type || 'Full Time', b.employment_status || 'Joined',
        b.email.trim(), b.image || null, b.is_reporting_manager ? 1 : 0,
      ]
    );

    const mgrIds = Array.isArray(b.reporting_manager_ids) ? b.reporting_manager_ids.map(Number).filter(Boolean) : [];
    for (const mid of mgrIds) {
      await conn.execute(
        `INSERT IGNORE INTO employee_reporting_managers (company_id, employee_id, manager_employee_id) VALUES (?, ?, ?)`,
        [req.companyId, empRes.insertId, mid]
      );
    }

    await conn.commit();
    res.status(201).json({ id: empRes.insertId, message: 'Employee created successfully' });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Employee ID or login email already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to create employee' });
  } finally {
    conn.release();
  }
});

router.put('/employees/:id', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const empIdNum = Number(req.params.id);
    const b = req.body || {};
    if (!b.name?.trim() || !b.emp_id?.trim() || !b.email?.trim()) {
      return res.status(400).json({ message: 'Name, Employee ID, and Email are required' });
    }
    if (b.password && b.password.trim().length > 0 && b.password.trim().length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const [existingRows] = await conn.execute(
      `SELECT id, user_id FROM employees WHERE id = ? AND company_id = ? LIMIT 1`,
      [empIdNum, req.companyId]
    );
    if (!existingRows.length) return res.status(404).json({ message: 'Employee not found' });

    await conn.beginTransaction();

    let userId = existingRows[0].user_id;
    if (userId) {
      if (b.password && b.password.trim().length >= 8) {
        const hash = await bcrypt.hash(b.password, 10);
        await conn.execute(
          `UPDATE users SET email=?, full_name=?, role_id=COALESCE(?, role_id), password_hash=?, profile_image=? WHERE id=? AND company_id=?`,
          [b.email.trim(), b.name.trim(), b.employee_role_id ? Number(b.employee_role_id) : null, hash, b.image || null, userId, req.companyId]
        );
      } else {
        await conn.execute(
          `UPDATE users SET email=?, full_name=?, role_id=COALESCE(?, role_id), profile_image=? WHERE id=? AND company_id=?`,
          [b.email.trim(), b.name.trim(), b.employee_role_id ? Number(b.employee_role_id) : null, b.image || null, userId, req.companyId]
        );
      }
    } else if (b.password && b.password.trim().length >= 8 && b.employee_role_id) {
      const hash = await bcrypt.hash(b.password, 10);
      const [userRes] = await conn.execute(
        `INSERT INTO users (organization_id, company_id, role_id, username, email, password_hash, full_name, profile_image, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [req.user.organization_id, req.companyId, Number(b.employee_role_id), b.email.trim(), b.email.trim(), hash, b.name.trim(), b.image || null]
      );
      userId = userRes.insertId;
    }

    await conn.execute(
      `UPDATE employees SET
        user_id=?, emp_id=?, name=?, mobile=?, employee_role_id=?, designation=?, department=?,
        dob=?, address=?, joining_date=?, employment_type=?, employment_status=?, email=?, image=?, is_reporting_manager=?
       WHERE id=? AND company_id=?`,
      [
        userId, b.emp_id.trim(), b.name.trim(), b.mobile || '',
        b.employee_role_id ? Number(b.employee_role_id) : null,
        b.designation || '', b.department || '', b.dob || null, b.address || '',
        b.joining_date || null, b.employment_type || 'Full Time', b.employment_status || 'Joined',
        b.email.trim(), b.image || null, b.is_reporting_manager ? 1 : 0, empIdNum, req.companyId,
      ]
    );

    await conn.execute(`DELETE FROM employee_reporting_managers WHERE employee_id = ? AND company_id = ?`, [empIdNum, req.companyId]);
    const mgrIds = Array.isArray(b.reporting_manager_ids) ? b.reporting_manager_ids.map(Number).filter(Boolean) : [];
    for (const mid of mgrIds) {
      if (mid === empIdNum) continue;
      await conn.execute(
        `INSERT IGNORE INTO employee_reporting_managers (company_id, employee_id, manager_employee_id) VALUES (?, ?, ?)`,
        [req.companyId, empIdNum, mid]
      );
    }

    await conn.commit();
    res.json({ message: 'Employee updated successfully' });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Employee ID or email already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to update employee' });
  } finally {
    conn.release();
  }
});

router.post('/employees/:id/education', async (req, res) => {
  try {
    const { degree, completion_year = '', percentage = '', college = '' } = req.body || {};
    if (!degree?.trim()) return res.status(400).json({ message: 'Degree is required' });
    const result = await query(
      `INSERT INTO employee_education (company_id, employee_id, degree, completion_year, percentage, college)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.companyId, Number(req.params.id), degree.trim(), completion_year.trim(), percentage.trim(), college.trim()]
    );
    res.status(201).json({ id: result.insertId, message: 'Education record added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to add education record' });
  }
});

router.put('/employees/education/:eduId', async (req, res) => {
  try {
    const { degree, completion_year = '', percentage = '', college = '' } = req.body || {};
    if (!degree?.trim()) return res.status(400).json({ message: 'Degree is required' });
    await query(
      `UPDATE employee_education SET degree=?, completion_year=?, percentage=?, college=?
       WHERE id=? AND company_id=?`,
      [degree.trim(), completion_year.trim(), percentage.trim(), college.trim(), req.params.eduId, req.companyId]
    );
    res.json({ message: 'Education record updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update education record' });
  }
});

router.delete('/employees/education/:eduId', async (req, res) => {
  try {
    await query(`DELETE FROM employee_education WHERE id=? AND company_id=?`, [req.params.eduId, req.companyId]);
    res.json({ message: 'Education record removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to remove education record' });
  }
});

export default router;
