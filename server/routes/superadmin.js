import express from 'express';
import bcrypt from 'bcryptjs';
import { getPool, query } from '../db/pool.js';
import { authenticate, requireSuperadmin } from '../middleware/auth.js';
import { getPagination } from '../utils/pagination.js';
import { DEFAULT_MASTER_DATA, DEFAULT_MASTER_DATA_VALUES } from '../db/seedData.js';

const router = express.Router();
router.use(authenticate, requireSuperadmin);

// =====================================================================
// MODULES & PAGE ASSIGNMENT
// =====================================================================
router.get('/modules', async (req, res) => {
  try {
    const modules = await query(
      `SELECT m.id, m.name, m.description, m.is_active,
              COUNT(mp.page_id) AS page_count
       FROM modules m
       LEFT JOIN module_pages mp ON mp.module_id = m.id
       GROUP BY m.id
       ORDER BY m.id ASC`
    );
    res.json({ data: modules });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load modules' });
  }
});

router.post('/modules', async (req, res) => {
  try {
    const { name, description = '', is_active = 1 } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: 'Module name is required' });
    const result = await query(
      `INSERT INTO modules (name, description, is_active) VALUES (?, ?, ?)`,
      [name.trim(), description.trim(), is_active ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, name: name.trim(), description: description.trim(), is_active: is_active ? 1 : 0 });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Module name already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to create module' });
  }
});

router.put('/modules/:id', async (req, res) => {
  try {
    const { name, description = '', is_active = 1 } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: 'Module name is required' });
    await query(
      `UPDATE modules SET name = ?, description = ?, is_active = ? WHERE id = ?`,
      [name.trim(), description.trim(), is_active ? 1 : 0, req.params.id]
    );
    res.json({ message: 'Module updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update module' });
  }
});

router.get('/pages', async (req, res) => {
  try {
    const pages = await query(
      `SELECT id, main_menu, sub_menu, page_key, route_path, icon, menu_order, sub_order, is_active
       FROM pages ORDER BY menu_order ASC, sub_order ASC`
    );
    res.json({ data: pages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load pages' });
  }
});

router.get('/modules/:id/pages', async (req, res) => {
  try {
    const allPages = await query(
      `SELECT id, main_menu, sub_menu, page_key, route_path, menu_order, sub_order
       FROM pages WHERE is_active = 1 ORDER BY menu_order ASC, sub_order ASC`
    );
    const assigned = await query(
      `SELECT page_id FROM module_pages WHERE module_id = ?`,
      [req.params.id]
    );
    const assignedIds = assigned.map((r) => r.page_id);
    res.json({ pages: allPages, assignedPageIds: assignedIds });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load module pages' });
  }
});

router.put('/modules/:id/pages', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const moduleId = Number(req.params.id);
    const pageIds = Array.isArray(req.body?.pageIds) ? req.body.pageIds.map(Number).filter(Boolean) : [];
    await conn.beginTransaction();
    await conn.execute(`DELETE FROM module_pages WHERE module_id = ?`, [moduleId]);
    for (const pid of pageIds) {
      await conn.execute(`INSERT IGNORE INTO module_pages (module_id, page_id) VALUES (?, ?)`, [moduleId, pid]);
    }
    await conn.commit();
    res.json({ message: 'Module pages updated successfully' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to assign pages to module' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// ORGANIZATIONS
// =====================================================================
router.get('/organizations/all', async (req, res) => {
  try {
    const rows = await query(`SELECT id, code, name FROM organizations WHERE is_active = 1 ORDER BY name ASC`);
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load organizations' });
  }
});

router.get('/organizations', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search ? `WHERE name LIKE ? OR code LIKE ?` : '';
    const params = search ? [`%${search}%`, `%${search}%`] : [];

    const countRows = await query(`SELECT COUNT(*) AS total FROM organizations ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT id, code, name, email_id, mobile_no, location, is_active, logo
       FROM organizations ${where}
       ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch organizations' });
  }
});

router.get('/organizations/:id', async (req, res) => {
  try {
    const rows = await query(`SELECT * FROM organizations WHERE id = ? LIMIT 1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Organization not found' });
    const modRows = await query(`SELECT module_id FROM organization_modules WHERE organization_id = ?`, [req.params.id]);
    res.json({ ...rows[0], module_ids: modRows.map((m) => m.module_id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch organization' });
  }
});

router.post('/organizations', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const b = req.body || {};
    if (!b.code?.trim() || !b.name?.trim()) {
      return res.status(400).json({ message: 'Organization code and name are required' });
    }
    await conn.beginTransaction();
    const [result] = await conn.execute(
      `INSERT INTO organizations (
        code, name, address_line_1, address_line_2, location, country, state, district,
        pincode, mobile_no, email_id, contact_person, contact_no, gst, pan, msme, logo, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.code.trim(), b.name.trim(), b.address_line_1 || '', b.address_line_2 || '',
        b.location || '', b.country || '', b.state || '', b.district || '',
        b.pincode || '', b.mobile_no || '', b.email_id || '', b.contact_person || '',
        b.contact_no || '', b.gst || '', b.pan || '', b.msme || '', b.logo || null,
        b.is_active === false || b.is_active === 0 ? 0 : 1,
      ]
    );
    const orgId = result.insertId;
    const moduleIds = Array.isArray(b.module_ids) ? b.module_ids.map(Number).filter(Boolean) : [];
    for (const mid of moduleIds) {
      await conn.execute(`INSERT IGNORE INTO organization_modules (organization_id, module_id) VALUES (?, ?)`, [orgId, mid]);
    }
    await conn.commit();
    res.status(201).json({ id: orgId, message: 'Organization created successfully' });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Organization code already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to create organization' });
  } finally {
    conn.release();
  }
});

router.put('/organizations/:id', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const orgId = Number(req.params.id);
    const b = req.body || {};
    if (!b.code?.trim() || !b.name?.trim()) {
      return res.status(400).json({ message: 'Organization code and name are required' });
    }
    await conn.beginTransaction();
    await conn.execute(
      `UPDATE organizations SET
        code=?, name=?, address_line_1=?, address_line_2=?, location=?, country=?, state=?, district=?,
        pincode=?, mobile_no=?, email_id=?, contact_person=?, contact_no=?, gst=?, pan=?, msme=?, logo=?, is_active=?
       WHERE id=?`,
      [
        b.code.trim(), b.name.trim(), b.address_line_1 || '', b.address_line_2 || '',
        b.location || '', b.country || '', b.state || '', b.district || '',
        b.pincode || '', b.mobile_no || '', b.email_id || '', b.contact_person || '',
        b.contact_no || '', b.gst || '', b.pan || '', b.msme || '', b.logo || null,
        b.is_active === false || b.is_active === 0 ? 0 : 1,
        orgId,
      ]
    );
    await conn.execute(`DELETE FROM organization_modules WHERE organization_id = ?`, [orgId]);
    const moduleIds = Array.isArray(b.module_ids) ? b.module_ids.map(Number).filter(Boolean) : [];
    for (const mid of moduleIds) {
      await conn.execute(`INSERT IGNORE INTO organization_modules (organization_id, module_id) VALUES (?, ?)`, [orgId, mid]);
    }
    await conn.commit();
    res.json({ message: 'Organization updated successfully' });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Organization code already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to update organization' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// COMPANIES (WITH AUTO-PROVISIONING)
// =====================================================================
router.get('/companies', async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query, 25);
    const search = (req.query.search || '').trim();
    const where = search ? `WHERE c.name LIKE ? OR c.code LIKE ?` : '';
    const params = search ? [`%${search}%`, `%${search}%`] : [];

    const countRows = await query(`SELECT COUNT(*) AS total FROM companies c ${where}`, params);
    const total = Number(countRows[0].total);
    const rows = await query(
      `SELECT c.id, c.code, c.name, c.email_id, c.organization_id, o.name AS organization_name,
              c.license_valid_from, c.license_valid_to, c.is_active, c.logo
       FROM companies c
       LEFT JOIN organizations o ON o.id = c.organization_id
       ${where}
       ORDER BY c.id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch companies' });
  }
});

router.get('/companies/:id', async (req, res) => {
  try {
    const rows = await query(`SELECT * FROM companies WHERE id = ? LIMIT 1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Company not found' });
    const modRows = await query(`SELECT module_id FROM company_modules WHERE company_id = ?`, [req.params.id]);
    res.json({ ...rows[0], module_ids: modRows.map((m) => m.module_id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch company' });
  }
});

router.post('/companies', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const b = req.body || {};
    if (!b.code?.trim() || !b.name?.trim() || !b.organization_id) {
      return res.status(400).json({ message: 'Company code, name, and organization are required' });
    }

    const companyCode = b.code.trim();
    const moduleIds = Array.isArray(b.module_ids) ? b.module_ids.map(Number).filter(Boolean) : [];

    await conn.beginTransaction();

    // 1. Insert company
    const [compRes] = await conn.execute(
      `INSERT INTO companies (
        organization_id, code, name, address_line_1, address_line_2, location, country, state, district,
        pincode, mobile_no, email_id, contact_person, contact_no, gst, pan, msme,
        license_valid_from, license_valid_to, logo, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(b.organization_id), companyCode, b.name.trim(),
        b.address_line_1 || '', b.address_line_2 || '', b.location || '',
        b.country || '', b.state || '', b.district || '', b.pincode || '',
        b.mobile_no || '', b.email_id || '', b.contact_person || '', b.contact_no || '',
        b.gst || '', b.pan || '', b.msme || '',
        b.license_valid_from || null, b.license_valid_to || null,
        b.logo || null, b.is_active === false || b.is_active === 0 ? 0 : 1,
      ]
    );
    const companyId = compRes.insertId;

    // 2. Link selected modules
    for (const mid of moduleIds) {
      await conn.execute(`INSERT IGNORE INTO company_modules (company_id, module_id) VALUES (?, ?)`, [companyId, mid]);
    }

    // 3. Create default Administrator role for this company
    const [roleRes] = await conn.execute(
      `INSERT INTO roles (company_id, name, description, is_superadmin, is_active)
       VALUES (?, 'Administrator', 'Default company administrator role', 0, 1)`,
      [companyId]
    );
    const adminRoleId = roleRes.insertId;

    // 4. Assign all pages from selected modules to Administrator role
    if (moduleIds.length > 0) {
      const placeholders = moduleIds.map(() => '?').join(',');
      const [modPages] = await conn.execute(
        `SELECT DISTINCT page_id FROM module_pages WHERE module_id IN (${placeholders})`,
        moduleIds
      );
      for (const mp of modPages) {
        await conn.execute(
          `INSERT IGNORE INTO role_pages (role_id, page_id) VALUES (?, ?)`,
          [adminRoleId, mp.page_id]
        );
      }
    }

    // 5. Create default login user: admin.{company_code} / admin@123
    const adminUsername = `admin.${companyCode.toLowerCase()}`;
    const passwordHash = await bcrypt.hash('admin@123', 10);
    await conn.execute(
      `INSERT INTO users (organization_id, company_id, role_id, username, email, password_hash, full_name, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [Number(b.organization_id), companyId, adminRoleId, adminUsername, b.email_id || '', passwordHash, `${b.name.trim()} Admin`]
    );

    // 6. Initialize App Settings from company details
    const fullAddress = [b.address_line_1, b.address_line_2].filter(Boolean).join(', ');
    await conn.execute(
      `INSERT INTO app_settings (company_id, company_name, description, address, city, pincode, gst_no, msme_no, logo, email_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [companyId, b.name.trim(), '', fullAddress, b.location || '', b.pincode || '', b.gst || '', b.msme || '', b.logo || null, b.email_id || '']
    );

    // 7. Seed default 10 Master Data categories + starter values
    for (const md of DEFAULT_MASTER_DATA) {
      const [mdRes] = await conn.execute(
        `INSERT INTO master_data (company_id, name, description, is_active) VALUES (?, ?, ?, 1)`,
        [companyId, md.name, md.description]
      );
      const values = DEFAULT_MASTER_DATA_VALUES[md.name] || [];
      let seq = 1;
      for (const v of values) {
        const vCode = v.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
        await conn.execute(
          `INSERT INTO master_data_values (company_id, master_data_id, value_code, value_name, sequence_order, is_active)
           VALUES (?, ?, ?, ?, ?, 1)`,
          [companyId, mdRes.insertId, vCode, v, seq++]
        );
      }
    }

    await conn.commit();
    res.status(201).json({
      id: companyId,
      admin_username: adminUsername,
      message: `Company created. Default login created: ${adminUsername} / admin@123`,
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Company code or generated admin username already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to create company' });
  } finally {
    conn.release();
  }
});

router.put('/companies/:id', async (req, res) => {
  const conn = await getPool().getConnection();
  try {
    const companyId = Number(req.params.id);
    const b = req.body || {};
    if (!b.code?.trim() || !b.name?.trim() || !b.organization_id) {
      return res.status(400).json({ message: 'Company code, name, and organization are required' });
    }

    await conn.beginTransaction();
    await conn.execute(
      `UPDATE companies SET
        organization_id=?, code=?, name=?, address_line_1=?, address_line_2=?, location=?, country=?, state=?, district=?,
        pincode=?, mobile_no=?, email_id=?, contact_person=?, contact_no=?, gst=?, pan=?, msme=?,
        license_valid_from=?, license_valid_to=?, logo=?, is_active=?
       WHERE id=?`,
      [
        Number(b.organization_id), b.code.trim(), b.name.trim(),
        b.address_line_1 || '', b.address_line_2 || '', b.location || '',
        b.country || '', b.state || '', b.district || '', b.pincode || '',
        b.mobile_no || '', b.email_id || '', b.contact_person || '', b.contact_no || '',
        b.gst || '', b.pan || '', b.msme || '',
        b.license_valid_from || null, b.license_valid_to || null,
        b.logo || null, b.is_active === false || b.is_active === 0 ? 0 : 1,
        companyId,
      ]
    );

    await conn.execute(`DELETE FROM company_modules WHERE company_id = ?`, [companyId]);
    const moduleIds = Array.isArray(b.module_ids) ? b.module_ids.map(Number).filter(Boolean) : [];
    for (const mid of moduleIds) {
      await conn.execute(`INSERT IGNORE INTO company_modules (company_id, module_id) VALUES (?, ?)`, [companyId, mid]);
    }

    // Ensure Administrator role receives newly added module pages if desired
    if (moduleIds.length > 0) {
      const [adminRoles] = await conn.execute(
        `SELECT id FROM roles WHERE company_id = ? AND name = 'Administrator' LIMIT 1`,
        [companyId]
      );
      if (adminRoles.length) {
        const placeholders = moduleIds.map(() => '?').join(',');
        const [modPages] = await conn.execute(
          `SELECT DISTINCT page_id FROM module_pages WHERE module_id IN (${placeholders})`,
          moduleIds
        );
        for (const mp of modPages) {
          await conn.execute(
            `INSERT IGNORE INTO role_pages (role_id, page_id) VALUES (?, ?)`,
            [adminRoles[0].id, mp.page_id]
          );
        }
      }
    }

    await conn.commit();
    res.json({ message: 'Company updated successfully' });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Company code already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Failed to update company' });
  } finally {
    conn.release();
  }
});

// Superadmin summary stats
router.get('/dashboard', async (req, res) => {
  try {
    const [[orgs]] = await getPool().execute(`SELECT COUNT(*) AS total FROM organizations`);
    const [[comps]] = await getPool().execute(`SELECT COUNT(*) AS total FROM companies`);
    const [[mods]] = await getPool().execute(`SELECT COUNT(*) AS total FROM modules`);
    const [[pages]] = await getPool().execute(`SELECT COUNT(*) AS total FROM pages`);
    res.json({
      organizations: Number(orgs.total),
      companies: Number(comps.total),
      modules: Number(mods.total),
      pages: Number(pages.total),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load dashboard summary' });
  }
});

export default router;
