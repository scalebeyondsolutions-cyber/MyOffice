import express from 'express';
import * as XLSX from 'xlsx';
import { getPool, query } from '../db/pool.js';
import { authenticate, requireCompanyUser } from '../middleware/auth.js';
import { getPagination } from '../utils/pagination.js';
import { todayYYYYMMDD } from '../utils/attendance.js';

const router = express.Router();
router.use(authenticate, requireCompanyUser);

async function nextCode(table, prefix, companyId) {
  const rows = await query(`SELECT COUNT(*) AS total FROM ${table} WHERE company_id = ?`, [companyId]);
  return `${prefix}-${String(Number(rows[0].total) + 1).padStart(4, '0')}`;
}

function calcLineItem(item, service) {
  const qty = Math.max(0, Number(item.quantity) || 1);
  const entered = Math.max(0, Number(item.entered_amount) || 0);
  const gstPct = Number(service?.gst_percent ?? item.gst_percent ?? 0);
  const cgstPct = Number(service?.cgst_percent ?? (gstPct / 2));
  const sgstPct = Number(service?.sgst_percent ?? (gstPct / 2));
  const taxMode = item.tax_mode === 'Including GST' ? 'Including GST' : 'Excluding GST';

  const grossEntered = qty * entered;
  let taxable = grossEntered;
  let gstAmt = 0;

  if (taxMode === 'Including GST' && gstPct > 0) {
    taxable = grossEntered / (1 + gstPct / 100);
    gstAmt = grossEntered - taxable;
  } else {
    taxable = grossEntered;
    gstAmt = (taxable * gstPct) / 100;
  }

  const cgstAmt = gstPct > 0 ? gstAmt * (cgstPct / gstPct) : 0;
  const sgstAmt = gstPct > 0 ? gstAmt * (sgstPct / gstPct) : 0;
  const lineTotal = taxable + cgstAmt + sgstAmt;

  return {
    service_id: service?.id || (item.service_id ? Number(item.service_id) : null),
    service_name: service?.service_name || item.service_name || '',
    hsn_code: service?.hsn_code || item.hsn_code || '',
    quantity: Number(qty.toFixed(2)),
    tax_mode: taxMode,
    entered_amount: Number(entered.toFixed(2)),
    gst_percent: Number(gstPct.toFixed(2)),
    cgst_percent: Number(cgstPct.toFixed(2)),
    sgst_percent: Number(sgstPct.toFixed(2)),
    taxable_amount: Number(taxable.toFixed(2)),
    cgst_amount: Number(cgstAmt.toFixed(2)),
    sgst_amount: Number(sgstAmt.toFixed(2)),
    line_total: Number(lineTotal.toFixed(2)),
  };
}

// =====================================================================
// DROPDOWN HELPERS
// =====================================================================
router.get('/projects-list', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, project_id, project_code, project_name, estimated_value
       FROM projects WHERE company_id = ? AND project_status = 'Active' ORDER BY project_name ASC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load projects list' });
  }
});

router.get('/customers-list', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, customer_id, customer_name, mobile_number, email_address
       FROM customers WHERE company_id = ? AND customer_status = 'Active' ORDER BY customer_name ASC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load customers list' });
  }
});

router.get('/clients-list', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, client_id, client_name, mobile_number, email_address
       FROM clients WHERE company_id = ? AND customer_status = 'Active' ORDER BY client_name ASC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load clients list' });
  }
});

router.get('/services-list', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, code, hsn_code, service_name, gst_percent, sgst_percent, cgst_percent
       FROM services WHERE company_id = ? AND is_active = 1 ORDER BY service_name ASC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load services list' });
  }
});

router.get('/leads-list', async (req, res) => {
  try {
    const rows = await query(
      `SELECT l.id, l.lead_id, l.lead_title, l.lead_status,
              c.customer_name, p.project_name
       FROM leads l
       LEFT JOIN customers c ON c.id = l.customer_id
       LEFT JOIN projects p ON p.id = l.project_id
       WHERE l.company_id = ? ORDER BY l.id DESC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load leads list' });
  }
});

// =====================================================================
// BULK TASK EXCEL TEMPLATE & UPLOAD
// =====================================================================
router.get('/tasks/template', async (req, res) => {
  try {
    const employees = await query(
      `SELECT emp_id AS employee_code, name AS employee_name, department
       FROM employees WHERE company_id = ? AND is_active = 1 ORDER BY name ASC`,
      [req.companyId]
    );
    const projects = await query(
      `SELECT project_code, project_id, project_name
       FROM projects WHERE company_id = ? AND project_status = 'Active' ORDER BY project_name ASC`,
      [req.companyId]
    );

    const wb = XLSX.utils.book_new();
    const taskSheet = XLSX.utils.json_to_sheet([
      {
        employee_code: employees[0]?.employee_code || 'EMP001',
        project_code: projects[0]?.project_code || projects[0]?.project_id || 'PRJ001',
        due_date: todayYYYYMMDD(),
        title: 'Sample Task Title',
        description: 'Task description here',
      },
    ]);
    XLSX.utils.book_append_sheet(wb, taskSheet, 'Tasks');

    const empSheet = XLSX.utils.json_to_sheet(
      employees.length ? employees : [{ employee_code: 'EMP001', employee_name: 'No employees yet', department: '' }]
    );
    XLSX.utils.book_append_sheet(wb, empSheet, 'Employees_Ref');

    const projSheet = XLSX.utils.json_to_sheet(
      projects.length ? projects : [{ project_code: 'PRJ001', project_id: 'PRJ-0001', project_name: 'No projects yet' }]
    );
    XLSX.utils.book_append_sheet(wb, projSheet, 'Projects_Ref');

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="bulk_tasks_template.xlsx"');
    res.send(buf);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to generate Excel template' });
  }
});

router.post('/tasks/bulk', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length) return res.status(400).json({ message: 'No task rows found in uploaded file' });

    const [emps] = await conn.execute(`SELECT id, emp_id, user_id FROM employees WHERE company_id = ?`, [req.companyId]);
    const empByCode = new Map(emps.map((e) => [String(e.emp_id).trim().toLowerCase(), e]));

    const [projs] = await conn.execute(`SELECT id, project_id, project_code, project_name FROM projects WHERE company_id = ?`, [req.companyId]);
    const projByCode = new Map();
    for (const p of projs) {
      if (p.project_code) projByCode.set(String(p.project_code).trim().toLowerCase(), p.project_name);
      if (p.project_id) projByCode.set(String(p.project_id).trim().toLowerCase(), p.project_name);
    }

    let inserted = 0;
    const errors = [];
    const today = todayYYYYMMDD();

    await conn.beginTransaction();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const empCode = String(r.employee_code || '').trim().toLowerCase();
      const title = String(r.title || '').trim();
      if (!empCode || !title) {
        errors.push(`Row ${i + 2}: missing employee_code or title`);
        continue;
      }
      const emp = empByCode.get(empCode);
      if (!emp) {
        errors.push(`Row ${i + 2}: employee_code "${r.employee_code}" not found`);
        continue;
      }
      const projKey = String(r.project_code || '').trim().toLowerCase();
      const projectName = projByCode.get(projKey) || String(r.project_code || '').trim();
      const dueDate = r.due_date ? String(r.due_date).slice(0, 10) : null;
      const desc = String(r.description || '').trim();

      await conn.execute(
        `INSERT INTO tasks (company_id, assigned_to_employee_id, assigned_by_user_id, project, title, description, task_date, due_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
        [req.companyId, emp.id, req.user.id, projectName, title, desc, today, dueDate]
      );
      if (emp.user_id) {
        await conn.execute(
          `INSERT INTO notifications (company_id, user_id, type, title, message, is_read)
           VALUES (?, ?, 'task_assigned', 'New Task Assigned', ?, 0)`,
          [req.companyId, emp.user_id, `${req.user.full_name || req.user.username} assigned you: "${title}"`]
        );
      }
      inserted++;
    }
    await conn.commit();
    res.json({ inserted, errors, message: `Imported ${inserted} task(s).` });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Bulk task upload failed' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// CRM -> LEADS
// =====================================================================
router.get('/leads', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search
      ? `WHERE l.company_id = ? AND (l.lead_title LIKE ? OR l.lead_id LIKE ? OR c.customer_name LIKE ?)`
      : `WHERE l.company_id = ?`;
    const params = search ? [req.companyId, `%${search}%`, `%${search}%`, `%${search}%`] : [req.companyId];

    const countRows = await query(
      `SELECT COUNT(*) AS total FROM leads l LEFT JOIN customers c ON c.id = l.customer_id ${where}`,
      params
    );
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT l.*, c.customer_name, p.project_name,
              cb.name AS created_by_name, ab.name AS assigned_to_name
       FROM leads l
       LEFT JOIN customers c ON c.id = l.customer_id
       LEFT JOIN projects p ON p.id = l.project_id
       LEFT JOIN employees cb ON cb.id = l.created_by_employee_id
       LEFT JOIN employees ab ON ab.id = l.assigned_to_employee_id
       ${where}
       ORDER BY l.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load leads' });
  }
});

router.post('/leads', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.lead_title?.trim()) return res.status(400).json({ message: 'Lead Title is required' });
    const leadCode = await nextCode('leads', 'LD', req.companyId);
    const result = await query(
      `INSERT INTO leads (
        company_id, lead_id, customer_id, project_id, lead_title, lead_description, requirement_details,
        estimated_budget, expected_closing_date, lead_priority, lead_source,
        created_by_employee_id, assigned_to_employee_id, lead_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.companyId, leadCode,
        b.customer_id ? Number(b.customer_id) : null,
        b.project_id ? Number(b.project_id) : null,
        b.lead_title.trim(), b.lead_description || '', b.requirement_details || '',
        b.estimated_budget ? Number(b.estimated_budget) : 0,
        b.expected_closing_date || null,
        b.lead_priority || 'Medium', b.lead_source || 'Field Visit',
        b.created_by_employee_id ? Number(b.created_by_employee_id) : null,
        b.assigned_to_employee_id ? Number(b.assigned_to_employee_id) : null,
        b.lead_status || 'New',
      ]
    );
    res.status(201).json({ id: result.insertId, lead_id: leadCode, message: `Lead ${leadCode} created` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create lead' });
  }
});

router.put('/leads/:id', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.lead_title?.trim()) return res.status(400).json({ message: 'Lead Title is required' });
    await query(
      `UPDATE leads SET
        customer_id=?, project_id=?, lead_title=?, lead_description=?, requirement_details=?,
        estimated_budget=?, expected_closing_date=?, lead_priority=?, lead_source=?,
        created_by_employee_id=?, assigned_to_employee_id=?, lead_status=?
       WHERE id=? AND company_id=?`,
      [
        b.customer_id ? Number(b.customer_id) : null,
        b.project_id ? Number(b.project_id) : null,
        b.lead_title.trim(), b.lead_description || '', b.requirement_details || '',
        b.estimated_budget ? Number(b.estimated_budget) : 0,
        b.expected_closing_date || null,
        b.lead_priority || 'Medium', b.lead_source || 'Field Visit',
        b.created_by_employee_id ? Number(b.created_by_employee_id) : null,
        b.assigned_to_employee_id ? Number(b.assigned_to_employee_id) : null,
        b.lead_status || 'New',
        req.params.id, req.companyId,
      ]
    );
    res.json({ message: 'Lead updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update lead' });
  }
});

// =====================================================================
// TELECALLING -> FOLLOW-UPS
// =====================================================================
router.get('/followups', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const date = req.query.date || '';
    const where = date ? `WHERE f.company_id = ? AND f.followup_date = ?` : `WHERE f.company_id = ?`;
    const params = date ? [req.companyId, date] : [req.companyId];

    const countRows = await query(`SELECT COUNT(*) AS total FROM followups f ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT f.*, l.lead_id AS lead_code, l.lead_title,
              c.customer_name, p.project_name, e.name AS telecaller_name
       FROM followups f
       LEFT JOIN leads l ON l.id = f.lead_id
       LEFT JOIN customers c ON c.id = l.customer_id
       LEFT JOIN projects p ON p.id = l.project_id
       LEFT JOIN employees e ON e.id = f.telecaller_employee_id
       ${where}
       ORDER BY f.followup_date DESC, f.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load follow-ups' });
  }
});

router.post('/followups', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.lead_id) return res.status(400).json({ message: 'Lead is required' });
    const fuCode = await nextCode('followups', 'FU', req.companyId);
    const result = await query(
      `INSERT INTO followups (
        company_id, followup_id, lead_id, telecaller_employee_id, followup_date, followup_time,
        followup_mode, contact_status, customer_response, discussion_notes,
        next_followup_date, next_followup_time, followup_status, lead_status, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.companyId, fuCode, Number(b.lead_id),
        b.telecaller_employee_id ? Number(b.telecaller_employee_id) : null,
        b.followup_date || todayYYYYMMDD(), b.followup_time || '',
        b.followup_mode || 'Phone', b.contact_status || 'Connected',
        b.customer_response || 'Interested', b.discussion_notes || '',
        b.next_followup_date || null, b.next_followup_time || '',
        b.followup_status || 'Pending', b.lead_status || 'Contacted', b.remarks || '',
      ]
    );
    if (b.lead_status) {
      await query(`UPDATE leads SET lead_status = ? WHERE id = ? AND company_id = ?`, [b.lead_status, Number(b.lead_id), req.companyId]);
    }
    res.status(201).json({ id: result.insertId, followup_id: fuCode, message: `Follow-up ${fuCode} saved` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to save follow-up' });
  }
});

router.put('/followups/:id', async (req, res) => {
  try {
    const b = req.body || {};
    await query(
      `UPDATE followups SET
        lead_id=?, telecaller_employee_id=?, followup_date=?, followup_time=?, followup_mode=?,
        contact_status=?, customer_response=?, discussion_notes=?, next_followup_date=?,
        next_followup_time=?, followup_status=?, lead_status=?, remarks=?
       WHERE id=? AND company_id=?`,
      [
        Number(b.lead_id), b.telecaller_employee_id ? Number(b.telecaller_employee_id) : null,
        b.followup_date || todayYYYYMMDD(), b.followup_time || '', b.followup_mode || 'Phone',
        b.contact_status || 'Connected', b.customer_response || 'Interested',
        b.discussion_notes || '', b.next_followup_date || null, b.next_followup_time || '',
        b.followup_status || 'Pending', b.lead_status || 'Contacted', b.remarks || '',
        req.params.id, req.companyId,
      ]
    );
    if (b.lead_status && b.lead_id) {
      await query(`UPDATE leads SET lead_status = ? WHERE id = ? AND company_id = ?`, [b.lead_status, Number(b.lead_id), req.companyId]);
    }
    res.json({ message: 'Follow-up updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update follow-up' });
  }
});

// =====================================================================
// SALES -> CLIENTS + CONTACTS + LINKED TABS
// =====================================================================
router.get('/clients', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search
      ? `WHERE company_id = ? AND (client_name LIKE ? OR client_id LIKE ? OR mobile_number LIKE ?)`
      : `WHERE company_id = ?`;
    const params = search ? [req.companyId, `%${search}%`, `%${search}%`, `%${search}%`] : [req.companyId];
    const countRows = await query(`SELECT COUNT(*) AS total FROM clients ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT * FROM clients ${where} ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load clients' });
  }
});

router.get('/clients/:id', async (req, res) => {
  try {
    const rows = await query(`SELECT * FROM clients WHERE id = ? AND company_id = ? LIMIT 1`, [req.params.id, req.companyId]);
    if (!rows.length) return res.status(404).json({ message: 'Client not found' });
    const client = rows[0];
    const contacts = await query(`SELECT * FROM client_contacts WHERE client_id = ? AND company_id = ? ORDER BY id DESC`, [client.id, req.companyId]);
    const leads = await query(
      `SELECT l.*, p.project_name, c.customer_name
       FROM leads l
       LEFT JOIN customers c ON c.id = l.customer_id
       LEFT JOIN projects p ON p.id = l.project_id
       WHERE l.company_id = ? AND (LOWER(c.customer_name) = LOWER(?) OR l.customer_id = ?)
       ORDER BY l.id DESC`,
      [req.companyId, client.client_name, client.id]
    );
    const invoices = await query(`SELECT * FROM invoices WHERE client_id = ? AND company_id = ? ORDER BY invoice_date DESC, id DESC`, [client.id, req.companyId]);
    const payments = await query(
      `SELECT p.*, i.invoice_no FROM payments p
       LEFT JOIN invoices i ON i.id = p.invoice_id
       WHERE p.client_id = ? AND p.company_id = ? ORDER BY p.payment_date DESC, p.id DESC`,
      [client.id, req.companyId]
    );
    res.json({ client, contacts, leads, invoices, payments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load client details' });
  }
});

router.post('/clients', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.client_name?.trim()) return res.status(400).json({ message: 'Client Name is required' });
    const clientCode = await nextCode('clients', 'CL', req.companyId);
    const result = await query(
      `INSERT INTO clients (
        company_id, client_id, client_type, client_name, contact_person, mobile_number,
        alternate_mobile, email_address, address, city, district, state, pincode, customer_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.companyId, clientCode, b.client_type || 'Business', b.client_name.trim(),
        b.contact_person || '', b.mobile_number || '', b.alternate_mobile || '',
        b.email_address || '', b.address || '', b.city || '', b.district || '',
        b.state || '', b.pincode || '', b.customer_status === 'Inactive' ? 'Inactive' : 'Active',
      ]
    );
    res.status(201).json({ id: result.insertId, client_id: clientCode, message: `Client ${clientCode} created` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create client' });
  }
});

router.put('/clients/:id', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.client_name?.trim()) return res.status(400).json({ message: 'Client Name is required' });
    await query(
      `UPDATE clients SET
        client_type=?, client_name=?, contact_person=?, mobile_number=?, alternate_mobile=?,
        email_address=?, address=?, city=?, district=?, state=?, pincode=?, customer_status=?
       WHERE id=? AND company_id=?`,
      [
        b.client_type || 'Business', b.client_name.trim(), b.contact_person || '',
        b.mobile_number || '', b.alternate_mobile || '', b.email_address || '',
        b.address || '', b.city || '', b.district || '', b.state || '', b.pincode || '',
        b.customer_status === 'Inactive' ? 'Inactive' : 'Active',
        req.params.id, req.companyId,
      ]
    );
    res.json({ message: 'Client updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update client' });
  }
});

router.post('/clients/:id/contacts', async (req, res) => {
  try {
    const { contact_name, designation = '', mobile_number = '', email_id = '' } = req.body || {};
    if (!contact_name?.trim()) return res.status(400).json({ message: 'Contact Name is required' });
    const result = await query(
      `INSERT INTO client_contacts (company_id, client_id, contact_name, designation, mobile_number, email_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.companyId, Number(req.params.id), contact_name.trim(), designation.trim(), mobile_number.trim(), email_id.trim()]
    );
    res.status(201).json({ id: result.insertId, message: 'Contact added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to add contact' });
  }
});

router.put('/clients/contacts/:contactId', async (req, res) => {
  try {
    const { contact_name, designation = '', mobile_number = '', email_id = '' } = req.body || {};
    await query(
      `UPDATE client_contacts SET contact_name=?, designation=?, mobile_number=?, email_id=?
       WHERE id=? AND company_id=?`,
      [contact_name.trim(), designation.trim(), mobile_number.trim(), email_id.trim(), req.params.contactId, req.companyId]
    );
    res.json({ message: 'Contact updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update contact' });
  }
});

// =====================================================================
// CRM -> SERVICES / PRODUCTS
// =====================================================================
router.get('/services', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const conds = ['company_id = ?'];
    const params = [req.companyId];
    if (req.query.service_code?.trim()) {
      conds.push('code LIKE ?');
      params.push(`%${req.query.service_code.trim()}%`);
    }
    if (req.query.service_hsn?.trim()) {
      conds.push('hsn_code LIKE ?');
      params.push(`%${req.query.service_hsn.trim()}%`);
    }
    if (req.query.service_name?.trim()) {
      conds.push('service_name LIKE ?');
      params.push(`%${req.query.service_name.trim()}%`);
    }
    const where = `WHERE ${conds.join(' AND ')}`;
    const countRows = await query(`SELECT COUNT(*) AS total FROM services ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT * FROM services ${where} ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load services' });
  }
});

router.post('/services', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.code?.trim() || !b.service_name?.trim()) {
      return res.status(400).json({ message: 'Service Code and Service Name are required' });
    }
    const gst = Number(b.gst_percent) || 0;
    const cgst = b.cgst_percent !== '' && b.cgst_percent !== undefined ? Number(b.cgst_percent) : gst / 2;
    const sgst = b.sgst_percent !== '' && b.sgst_percent !== undefined ? Number(b.sgst_percent) : gst / 2;
    const result = await query(
      `INSERT INTO services (company_id, code, hsn_code, service_name, gst_percent, sgst_percent, cgst_percent, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.companyId, b.code.trim(), b.hsn_code || '', b.service_name.trim(), gst, sgst, cgst, b.description || '']
    );
    res.status(201).json({ id: result.insertId, message: 'Service created' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create service' });
  }
});

router.put('/services/:id', async (req, res) => {
  try {
    const b = req.body || {};
    const gst = Number(b.gst_percent) || 0;
    const cgst = b.cgst_percent !== '' && b.cgst_percent !== undefined ? Number(b.cgst_percent) : gst / 2;
    const sgst = b.sgst_percent !== '' && b.sgst_percent !== undefined ? Number(b.sgst_percent) : gst / 2;
    await query(
      `UPDATE services SET code=?, hsn_code=?, service_name=?, gst_percent=?, sgst_percent=?, cgst_percent=?, description=?
       WHERE id=? AND company_id=?`,
      [b.code.trim(), b.hsn_code || '', b.service_name.trim(), gst, sgst, cgst, b.description || '', req.params.id, req.companyId]
    );
    res.json({ message: 'Service updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update service' });
  }
});

// =====================================================================
// SALES -> GST INVOICES
// =====================================================================
router.get('/invoices', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const conds = ['i.company_id = ?'];
    const params = [req.companyId];
    if (req.query.invoice_no?.trim()) {
      conds.push('i.invoice_no LIKE ?');
      params.push(`%${req.query.invoice_no.trim()}%`);
    }
    if (req.query.invoice_client?.trim()) {
      conds.push('c.client_name LIKE ?');
      params.push(`%${req.query.invoice_client.trim()}%`);
    }
    if (req.query.invoice_date_from) {
      conds.push('i.invoice_date >= ?');
      params.push(req.query.invoice_date_from);
    }
    if (req.query.invoice_date_to) {
      conds.push('i.invoice_date <= ?');
      params.push(req.query.invoice_date_to);
    }
    const where = `WHERE ${conds.join(' AND ')}`;
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM invoices i LEFT JOIN clients c ON c.id = i.client_id ${where}`,
      params
    );
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT i.*, c.client_name
       FROM invoices i LEFT JOIN clients c ON c.id = i.client_id
       ${where} ORDER BY i.invoice_date DESC, i.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load invoices' });
  }
});

router.get('/invoices/:id', async (req, res) => {
  try {
    const rows = await query(
      `SELECT i.*, c.client_name, c.address AS client_address, c.city AS client_city,
              c.state AS client_state, c.pincode AS client_pincode, c.mobile_number AS client_mobile, c.email_address AS client_email
       FROM invoices i LEFT JOIN clients c ON c.id = i.client_id
       WHERE i.id = ? AND i.company_id = ? LIMIT 1`,
      [req.params.id, req.companyId]
    );
    if (!rows.length) return res.status(404).json({ message: 'Invoice not found' });
    const items = await query(`SELECT * FROM invoice_items WHERE invoice_id = ? AND company_id = ?`, [req.params.id, req.companyId]);
    const payments = await query(`SELECT * FROM payments WHERE invoice_id = ? AND company_id = ? ORDER BY payment_date DESC`, [req.params.id, req.companyId]);
    res.json({ invoice: rows[0], items, payments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load invoice details' });
  }
});

router.post('/invoices', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const { client_id, invoice_date, invoice_no, notes = '', items = [] } = req.body || {};
    if (!client_id || !invoice_date || !items.length) {
      return res.status(400).json({ message: 'Client, invoice date, and at least one service item are required' });
    }
    const finalInvNo = invoice_no?.trim() || await nextCode('invoices', 'INV', req.companyId);
    const [svcRows] = await conn.execute(`SELECT * FROM services WHERE company_id = ?`, [req.companyId]);
    const svcMap = new Map(svcRows.map((s) => [s.id, s]));

    const computed = items.map((it) => calcLineItem(it, svcMap.get(Number(it.service_id))));
    const subtotal = computed.reduce((s, x) => s + x.taxable_amount, 0);
    const cgstTotal = computed.reduce((s, x) => s + x.cgst_amount, 0);
    const sgstTotal = computed.reduce((s, x) => s + x.sgst_amount, 0);
    const gstTotal = cgstTotal + sgstTotal;
    const grandTotal = subtotal + gstTotal;

    await conn.beginTransaction();
    const [invRes] = await conn.execute(
      `INSERT INTO invoices (company_id, client_id, invoice_no, invoice_date, subtotal, cgst_total, sgst_total, gst_total, grand_total, paid_total, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'Unpaid', ?)`,
      [req.companyId, Number(client_id), finalInvNo, invoice_date, subtotal.toFixed(2), cgstTotal.toFixed(2), sgstTotal.toFixed(2), gstTotal.toFixed(2), grandTotal.toFixed(2), notes]
    );
    for (const c of computed) {
      await conn.execute(
        `INSERT INTO invoice_items (company_id, invoice_id, service_id, service_name, hsn_code, quantity, tax_mode, entered_amount, gst_percent, cgst_percent, sgst_percent, taxable_amount, cgst_amount, sgst_amount, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.companyId, invRes.insertId, c.service_id, c.service_name, c.hsn_code, c.quantity, c.tax_mode, c.entered_amount, c.gst_percent, c.cgst_percent, c.sgst_percent, c.taxable_amount, c.cgst_amount, c.sgst_amount, c.line_total]
      );
    }
    await conn.commit();
    res.status(201).json({ id: invRes.insertId, invoice_no: finalInvNo, message: `Invoice ${finalInvNo} created` });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Invoice number already exists' });
    console.error(err);
    res.status(500).json({ message: 'Failed to create invoice' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// SALES -> QUOTATIONS
// =====================================================================
router.get('/quotations', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const conds = ['q.company_id = ?'];
    const params = [req.companyId];
    if (req.query.quotation_no?.trim()) {
      conds.push('q.quotation_no LIKE ?');
      params.push(`%${req.query.quotation_no.trim()}%`);
    }
    if (req.query.quotation_client?.trim()) {
      conds.push('c.client_name LIKE ?');
      params.push(`%${req.query.quotation_client.trim()}%`);
    }
    if (req.query.quotation_date_from) {
      conds.push('q.quotation_date >= ?');
      params.push(req.query.quotation_date_from);
    }
    if (req.query.quotation_date_to) {
      conds.push('q.quotation_date <= ?');
      params.push(req.query.quotation_date_to);
    }
    const where = `WHERE ${conds.join(' AND ')}`;
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM quotations q LEFT JOIN clients c ON c.id = q.client_id ${where}`,
      params
    );
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT q.*, c.client_name
       FROM quotations q LEFT JOIN clients c ON c.id = q.client_id
       ${where} ORDER BY q.quotation_date DESC, q.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load quotations' });
  }
});

router.get('/quotations/:id', async (req, res) => {
  try {
    const rows = await query(
      `SELECT q.*, c.client_name, c.address AS client_address, c.city AS client_city,
              c.state AS client_state, c.pincode AS client_pincode, c.mobile_number AS client_mobile, c.email_address AS client_email
       FROM quotations q LEFT JOIN clients c ON c.id = q.client_id
       WHERE q.id = ? AND q.company_id = ? LIMIT 1`,
      [req.params.id, req.companyId]
    );
    if (!rows.length) return res.status(404).json({ message: 'Quotation not found' });
    const items = await query(`SELECT * FROM quotation_items WHERE quotation_id = ? AND company_id = ?`, [req.params.id, req.companyId]);
    res.json({ quotation: rows[0], items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load quotation' });
  }
});

router.post('/quotations', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const { client_id, quotation_date, quotation_no, notes = '', items = [] } = req.body || {};
    if (!client_id || !quotation_date || !items.length) {
      return res.status(400).json({ message: 'Client, quotation date, and at least one service item are required' });
    }
    const finalQNo = quotation_no?.trim() || await nextCode('quotations', 'QT', req.companyId);
    const [svcRows] = await conn.execute(`SELECT * FROM services WHERE company_id = ?`, [req.companyId]);
    const svcMap = new Map(svcRows.map((s) => [s.id, s]));

    const computed = items.map((it) => calcLineItem(it, svcMap.get(Number(it.service_id))));
    const subtotal = computed.reduce((s, x) => s + x.taxable_amount, 0);
    const cgstTotal = computed.reduce((s, x) => s + x.cgst_amount, 0);
    const sgstTotal = computed.reduce((s, x) => s + x.sgst_amount, 0);
    const gstTotal = cgstTotal + sgstTotal;
    const grandTotal = subtotal + gstTotal;

    await conn.beginTransaction();
    const [qRes] = await conn.execute(
      `INSERT INTO quotations (company_id, client_id, quotation_no, quotation_date, subtotal, cgst_total, sgst_total, gst_total, grand_total, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.companyId, Number(client_id), finalQNo, quotation_date, subtotal.toFixed(2), cgstTotal.toFixed(2), sgstTotal.toFixed(2), gstTotal.toFixed(2), grandTotal.toFixed(2), notes]
    );
    for (const c of computed) {
      await conn.execute(
        `INSERT INTO quotation_items (company_id, quotation_id, service_id, service_name, hsn_code, quantity, tax_mode, entered_amount, gst_percent, cgst_percent, sgst_percent, taxable_amount, cgst_amount, sgst_amount, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.companyId, qRes.insertId, c.service_id, c.service_name, c.hsn_code, c.quantity, c.tax_mode, c.entered_amount, c.gst_percent, c.cgst_percent, c.sgst_percent, c.taxable_amount, c.cgst_amount, c.sgst_amount, c.line_total]
      );
    }
    await conn.commit();
    res.status(201).json({ id: qRes.insertId, quotation_no: finalQNo, message: `Quotation ${finalQNo} created` });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Quotation number already exists' });
    console.error(err);
    res.status(500).json({ message: 'Failed to create quotation' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// SALES -> PAYMENTS
// =====================================================================
router.get('/payments', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const conds = ['p.company_id = ?'];
    const params = [req.companyId];
    if (req.query.payment_invoice_no?.trim()) {
      conds.push('i.invoice_no LIKE ?');
      params.push(`%${req.query.payment_invoice_no.trim()}%`);
    }
    if (req.query.payment_client?.trim()) {
      conds.push('c.client_name LIKE ?');
      params.push(`%${req.query.payment_client.trim()}%`);
    }
    if (req.query.payment_date_from) {
      conds.push('p.payment_date >= ?');
      params.push(req.query.payment_date_from);
    }
    if (req.query.payment_date_to) {
      conds.push('p.payment_date <= ?');
      params.push(req.query.payment_date_to);
    }

    const sortMap = {
      date: 'p.payment_date',
      invoice_no: 'i.invoice_no',
      client: 'c.client_name',
      amount: 'p.payment_amount',
      mode: 'p.payment_mode',
      ref_no: 'p.ref_no',
    };
    const sortCol = sortMap[req.query.payment_sort] || 'p.payment_date';
    const dir = req.query.payment_direction === 'asc' ? 'ASC' : 'DESC';

    const where = `WHERE ${conds.join(' AND ')}`;
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM payments p
       LEFT JOIN invoices i ON i.id = p.invoice_id
       LEFT JOIN clients c ON c.id = p.client_id ${where}`,
      params
    );
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT p.*, i.invoice_no, c.client_name
       FROM payments p
       LEFT JOIN invoices i ON i.id = p.invoice_id
       LEFT JOIN clients c ON c.id = p.client_id
       ${where} ORDER BY ${sortCol} ${dir}, p.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load payments' });
  }
});

router.post('/payments', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const { invoice_id, payment_date, payment_amount, payment_mode = 'Bank Transfer', ref_no = '' } = req.body || {};
    if (!invoice_id || !payment_amount || Number(payment_amount) <= 0) {
      return res.status(400).json({ message: 'Invoice and positive payment amount are required' });
    }
    const [invRows] = await conn.execute(
      `SELECT id, client_id, grand_total, paid_total FROM invoices WHERE id = ? AND company_id = ? LIMIT 1`,
      [Number(invoice_id), req.companyId]
    );
    if (!invRows.length) return res.status(404).json({ message: 'Invoice not found' });
    const inv = invRows[0];

    await conn.beginTransaction();
    await conn.execute(
      `INSERT INTO payments (company_id, invoice_id, client_id, payment_date, payment_amount, payment_mode, ref_no)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.companyId, inv.id, inv.client_id, payment_date || todayYYYYMMDD(), Number(payment_amount), payment_mode, ref_no]
    );

    const [[sumRow]] = await conn.execute(
      `SELECT COALESCE(SUM(payment_amount), 0) AS total_paid FROM payments WHERE invoice_id = ? AND company_id = ?`,
      [inv.id, req.companyId]
    );
    const paidTotal = Number(sumRow.total_paid);
    const status = paidTotal >= Number(inv.grand_total) ? 'Paid' : paidTotal > 0 ? 'Partial' : 'Unpaid';
    await conn.execute(
      `UPDATE invoices SET paid_total = ?, status = ? WHERE id = ? AND company_id = ?`,
      [paidTotal.toFixed(2), status, inv.id, req.companyId]
    );
    await conn.commit();
    res.status(201).json({ message: 'Payment recorded successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to record payment' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// ACCOUNTS -> EXPENSES
// =====================================================================
router.get('/expenses', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search
      ? `WHERE company_id = ? AND (expense_type LIKE ? OR vendor_name LIKE ? OR bill_no LIKE ?)`
      : `WHERE company_id = ?`;
    const params = search ? [req.companyId, `%${search}%`, `%${search}%`, `%${search}%`] : [req.companyId];
    const countRows = await query(`SELECT COUNT(*) AS total FROM expenses ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT * FROM expenses ${where} ORDER BY expense_date DESC, id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load expenses' });
  }
});

router.get('/expenses/:id', async (req, res) => {
  try {
    const rows = await query(`SELECT * FROM expenses WHERE id = ? AND company_id = ? LIMIT 1`, [req.params.id, req.companyId]);
    if (!rows.length) return res.status(404).json({ message: 'Expense not found' });
    res.json({ expense: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load expense' });
  }
});

router.post('/expenses', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.expense_type?.trim() || !b.expense_date) {
      return res.status(400).json({ message: 'Expense type and date are required' });
    }
    const amt = Number(b.amount) || 0;
    const gst = Number(b.gst_amount) || 0;
    const total = amt + gst;
    const paid = Number(b.paid_amount) || 0;
    const pending = Math.max(0, total - paid);

    const result = await query(
      `INSERT INTO expenses (company_id, expense_type, expense_date, vendor_name, vendor_no, gst_no, bill_no, amount, gst_amount, total_amount, paid_amount, pending_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.companyId, b.expense_type.trim(), b.expense_date, b.vendor_name || '', b.vendor_no || '', b.gst_no || '', b.bill_no || '', amt.toFixed(2), gst.toFixed(2), total.toFixed(2), paid.toFixed(2), pending.toFixed(2)]
    );
    res.status(201).json({ id: result.insertId, message: 'Expense recorded' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to record expense' });
  }
});

router.put('/expenses/:id', async (req, res) => {
  try {
    const b = req.body || {};
    const amt = Number(b.amount) || 0;
    const gst = Number(b.gst_amount) || 0;
    const total = amt + gst;
    const paid = Number(b.paid_amount) || 0;
    const pending = Math.max(0, total - paid);

    await query(
      `UPDATE expenses SET expense_type=?, expense_date=?, vendor_name=?, vendor_no=?, gst_no=?, bill_no=?, amount=?, gst_amount=?, total_amount=?, paid_amount=?, pending_amount=?
       WHERE id=? AND company_id=?`,
      [b.expense_type.trim(), b.expense_date, b.vendor_name || '', b.vendor_no || '', b.gst_no || '', b.bill_no || '', amt.toFixed(2), gst.toFixed(2), total.toFixed(2), paid.toFixed(2), pending.toFixed(2), req.params.id, req.companyId]
    );
    res.json({ message: 'Expense updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update expense' });
  }
});

export default router;
