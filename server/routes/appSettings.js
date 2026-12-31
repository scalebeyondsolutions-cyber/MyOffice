const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Public branding info for login page & navbar
router.get('/public', async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT company_name, description, logo FROM app_settings ORDER BY id ASC LIMIT 1'
    );
    res.json(rows[0] || { company_name: 'MyOffice', description: '', logo: null });
  } catch (err) {
    console.error('App settings public error:', err);
    res.status(500).json({ error: 'Failed to load app settings' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM app_settings ORDER BY id ASC LIMIT 1');
    res.json(
      rows[0] || {
        company_name: 'MyOffice',
        description: '',
        address: '',
        city: '',
        pincode: '',
        gst_no: '',
        msme_no: '',
        logo: null,
        email_id: '',
        email_password: '',
        whatsapp_config_url: '',
        instagram_url: '',
      }
    );
  } catch (err) {
    console.error('App settings get error:', err);
    res.status(500).json({ error: 'Failed to load app settings' });
  }
});

router.put('/', authenticate, async (req, res) => {
  try {
    const {
      company_name,
      description,
      address,
      city,
      pincode,
      gst_no,
      msme_no,
      logo,
      email_id,
      email_password,
      whatsapp_config_url,
      instagram_url,
    } = req.body || {};

    if (!company_name || !company_name.trim()) {
      return res.status(400).json({ error: 'Company name is required' });
    }

    const pool = getPool();
    const [existing] = await pool.query('SELECT id FROM app_settings ORDER BY id ASC LIMIT 1');

    if (existing.length === 0) {
      await pool.query(
        `INSERT INTO app_settings
         (company_name, description, address, city, pincode, gst_no, msme_no, logo,
          email_id, email_password, whatsapp_config_url, instagram_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          company_name.trim(),
          description || null,
          address || null,
          city || null,
          pincode || null,
          gst_no || null,
          msme_no || null,
          logo !== undefined ? logo : null,
          email_id || null,
          email_password || null,
          whatsapp_config_url || null,
          instagram_url || null,
        ]
      );
    } else {
      await pool.query(
        `UPDATE app_settings
         SET company_name = ?, description = ?, address = ?, city = ?, pincode = ?,
             gst_no = ?, msme_no = ?, logo = ?,
             email_id = ?, email_password = ?, whatsapp_config_url = ?, instagram_url = ?
         WHERE id = ?`,
        [
          company_name.trim(),
          description || null,
          address || null,
          city || null,
          pincode || null,
          gst_no || null,
          msme_no || null,
          logo !== undefined ? logo : null,
          email_id || null,
          email_password || null,
          whatsapp_config_url || null,
          instagram_url || null,
          existing[0].id,
        ]
      );
    }

    const [[updated]] = await pool.query('SELECT * FROM app_settings ORDER BY id ASC LIMIT 1');
    res.json(updated);
  } catch (err) {
    console.error('App settings update error:', err);
    res.status(500).json({ error: 'Failed to save app settings' });
  }
});

module.exports = router;
