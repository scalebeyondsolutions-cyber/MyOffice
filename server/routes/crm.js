import express from 'express';
import { query } from '../db/pool.js';
import { authenticate, requireCompanyUser } from '../middleware/auth.js';
import { getPagination } from '../utils/pagination.js';

const router = express.Router();
router.use(authenticate, requireCompanyUser);

async function nextCode(table, column, prefix, companyId) {
  const rows = await query(
    `SELECT COUNT(*) AS total FROM ${table} WHERE company_id = ?`,
    [companyId]
  );
  const num = Number(rows[0].total) + 1;
  return `${prefix}-${String(num).padStart(4, '0')}`;
}

// =====================================================================
// FINANCIAL YEARS
// =====================================================================
router.get('/financial-years', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, code, year_label, start_date, end_date, is_active
       FROM financial_years WHERE company_id = ?
       ORDER BY start_date DESC, id DESC`,
      [req.companyId]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load financial years' });
  }
});

router.post('/financial-years', async (req, res) => {
  try {
    const { code, year_label, start_date, end_date, is_active = 1 } = req.body || {};
    if (!code?.trim() || !year_label?.trim() || !start_date || !end_date) {
      return res.status(400).json({ message: 'Code, Year, Start Date, and End Date are required' });
    }
    const result = await query(
      `INSERT INTO financial_years (company_id, code, year_label, start_date, end_date, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.companyId, code.trim(), year_label.trim(), start_date, end_date, is_active ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, message: 'Financial year created' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create financial year' });
  }
});

router.put('/financial-years/:id', async (req, res) => {
  try {
    const { code, year_label, start_date, end_date, is_active = 1 } = req.body || {};
    if (!code?.trim() || !year_label?.trim() || !start_date || !end_date) {
      return res.status(400).json({ message: 'Code, Year, Start Date, and End Date are required' });
    }
    await query(
      `UPDATE financial_years SET code=?, year_label=?, start_date=?, end_date=?, is_active=?
       WHERE id=? AND company_id=?`,
      [code.trim(), year_label.trim(), start_date, end_date, is_active ? 1 : 0, req.params.id, req.companyId]
    );
    res.json({ message: 'Financial year updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update financial year' });
  }
});

// =====================================================================
// CRM -> CUSTOMERS
// =====================================================================
router.get('/customers', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search
      ? `WHERE c.company_id = ? AND (c.customer_name LIKE ? OR c.customer_id LIKE ? OR c.mobile_number LIKE ?)`
      : `WHERE c.company_id = ?`;
    const params = search
      ? [req.companyId, `%${search}%`, `%${search}%`, `%${search}%`]
      : [req.companyId];

    const countRows = await query(`SELECT COUNT(*) AS total FROM customers c ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT c.*, e.name AS visited_by_name
       FROM customers c
       LEFT JOIN employees e ON e.id = c.visited_by_employee_id
       ${where}
       ORDER BY c.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load customers' });
  }
});

router.post('/customers', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.customer_name?.trim()) {
      return res.status(400).json({ message: 'Customer Name is required' });
    }
    const custCode = await nextCode('customers', 'customer_id', 'CUST', req.companyId);
    const result = await query(
      `INSERT INTO customers (
        company_id, customer_id, customer_type, customer_name, contact_person,
        mobile_number, alternate_mobile, email_address, address, city, district, state, pincode,
        customer_category, lead_source, visited_by_employee_id, visit_date, visit_notes,
        next_visit_date, customer_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.companyId, custCode, b.customer_type || 'Business', b.customer_name.trim(),
        b.contact_person || '', b.mobile_number || '', b.alternate_mobile || '',
        b.email_address || '', b.address || '', b.city || '', b.district || '',
        b.state || '', b.pincode || '', b.customer_category || '', b.lead_source || 'Field Visit',
        b.visited_by_employee_id ? Number(b.visited_by_employee_id) : null,
        b.visit_date || null, b.visit_notes || '', b.next_visit_date || null,
        b.customer_status === 'Inactive' ? 'Inactive' : 'Active',
      ]
    );
    res.status(201).json({ id: result.insertId, customer_id: custCode, message: `Customer ${custCode} created` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create customer' });
  }
});

router.put('/customers/:id', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.customer_name?.trim()) {
      return res.status(400).json({ message: 'Customer Name is required' });
    }
    await query(
      `UPDATE customers SET
        customer_type=?, customer_name=?, contact_person=?, mobile_number=?, alternate_mobile=?,
        email_address=?, address=?, city=?, district=?, state=?, pincode=?, customer_category=?,
        lead_source=?, visited_by_employee_id=?, visit_date=?, visit_notes=?, next_visit_date=?, customer_status=?
       WHERE id=? AND company_id=?`,
      [
        b.customer_type || 'Business', b.customer_name.trim(), b.contact_person || '',
        b.mobile_number || '', b.alternate_mobile || '', b.email_address || '',
        b.address || '', b.city || '', b.district || '', b.state || '', b.pincode || '',
        b.customer_category || '', b.lead_source || 'Field Visit',
        b.visited_by_employee_id ? Number(b.visited_by_employee_id) : null,
        b.visit_date || null, b.visit_notes || '', b.next_visit_date || null,
        b.customer_status === 'Inactive' ? 'Inactive' : 'Active',
        req.params.id, req.companyId,
      ]
    );
    res.json({ message: 'Customer updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update customer' });
  }
});

// =====================================================================
// CRM -> PROJECTS
// =====================================================================
router.get('/projects', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search
      ? `WHERE company_id = ? AND (project_name LIKE ? OR project_code LIKE ? OR project_id LIKE ?)`
      : `WHERE company_id = ?`;
    const params = search
      ? [req.companyId, `%${search}%`, `%${search}%`, `%${search}%`]
      : [req.companyId];

    const countRows = await query(`SELECT COUNT(*) AS total FROM projects ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT * FROM projects ${where} ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load projects' });
  }
});

router.post('/projects', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.project_name?.trim()) {
      return res.status(400).json({ message: 'Project Name is required' });
    }
    const projCode = await nextCode('projects', 'project_id', 'PRJ', req.companyId);
    const result = await query(
      `INSERT INTO projects (
        company_id, project_id, project_name, project_code, project_description,
        project_category, estimated_value, start_date, end_date, project_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.companyId, projCode, b.project_name.trim(), b.project_code || '',
        b.project_description || '', b.project_category || '',
        b.estimated_value ? Number(b.estimated_value) : 0,
        b.start_date || null, b.end_date || null,
        b.project_status === 'Inactive' ? 'Inactive' : 'Active',
      ]
    );
    res.status(201).json({ id: result.insertId, project_id: projCode, message: `Project ${projCode} created` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create project' });
  }
});

router.put('/projects/:id', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.project_name?.trim()) {
      return res.status(400).json({ message: 'Project Name is required' });
    }
    await query(
      `UPDATE projects SET
        project_name=?, project_code=?, project_description=?, project_category=?,
        estimated_value=?, start_date=?, end_date=?, project_status=?
       WHERE id=? AND company_id=?`,
      [
        b.project_name.trim(), b.project_code || '', b.project_description || '',
        b.project_category || '', b.estimated_value ? Number(b.estimated_value) : 0,
        b.start_date || null, b.end_date || null,
        b.project_status === 'Inactive' ? 'Inactive' : 'Active',
        req.params.id, req.companyId,
      ]
    );
    res.json({ message: 'Project updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update project' });
  }
});

export default router;
