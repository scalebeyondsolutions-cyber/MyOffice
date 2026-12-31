const express = require('express');
const { getPool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function toCode(str) {
  return String(str || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

router.get('/', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT md.id, md.name, md.code, md.description, md.is_active,
              COUNT(mdv.id) AS values_count
       FROM master_data md
       LEFT JOIN master_data_values mdv ON mdv.master_data_id = md.id
       GROUP BY md.id
       ORDER BY md.id ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error('Master data list error:', err);
    res.status(500).json({ error: 'Failed to load master data' });
  }
});

// Get active values by master data code (for dropdowns)
router.get('/by-code/:code', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT mdv.id, mdv.value_code, mdv.value_name, mdv.sequence_order
       FROM master_data_values mdv
       INNER JOIN master_data md ON md.id = mdv.master_data_id
       WHERE md.code = ? AND md.is_active = 1 AND mdv.is_active = 1
       ORDER BY mdv.sequence_order ASC, mdv.value_name ASC`,
      [req.params.code.toUpperCase()]
    );
    res.json(rows);
  } catch (err) {
    console.error('Master data by code error:', err);
    res.status(500).json({ error: 'Failed to load dropdown values' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { name, code, description, is_active = 1 } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Master data name is required' });
    }
    const finalCode = code && code.trim() ? toCode(code) : toCode(name);
    const pool = getPool();
    const [result] = await pool.query(
      'INSERT INTO master_data (name, code, description, is_active) VALUES (?, ?, ?, ?)',
      [name.trim(), finalCode, description || null, is_active ? 1 : 0]
    );
    const [[created]] = await pool.query('SELECT * FROM master_data WHERE id = ?', [result.insertId]);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Master data name or code already exists' });
    }
    console.error('Master data create error:', err);
    res.status(500).json({ error: 'Failed to create master data' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const { name, code, description, is_active = 1 } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Master data name is required' });
    }
    const finalCode = code && code.trim() ? toCode(code) : toCode(name);
    const pool = getPool();
    await pool.query(
      'UPDATE master_data SET name = ?, code = ?, description = ?, is_active = ? WHERE id = ?',
      [name.trim(), finalCode, description || null, is_active ? 1 : 0, req.params.id]
    );
    const [[updated]] = await pool.query('SELECT * FROM master_data WHERE id = ?', [req.params.id]);
    if (!updated) return res.status(404).json({ error: 'Master data not found' });
    res.json(updated);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Master data name or code already exists' });
    }
    console.error('Master data update error:', err);
    res.status(500).json({ error: 'Failed to update master data' });
  }
});

router.get('/:id/values', authenticate, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, master_data_id, value_code, value_name, sequence_order, is_active
       FROM master_data_values
       WHERE master_data_id = ?
       ORDER BY sequence_order ASC, id ASC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('Master data values list error:', err);
    res.status(500).json({ error: 'Failed to load values' });
  }
});

router.post('/:id/values', authenticate, async (req, res) => {
  try {
    const { value_code, value_name, sequence_order = 1, is_active = 1 } = req.body || {};
    if (!value_name || !value_name.trim()) {
      return res.status(400).json({ error: 'Value name is required' });
    }
    const finalCode = value_code && value_code.trim() ? toCode(value_code) : toCode(value_name);
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO master_data_values (master_data_id, value_code, value_name, sequence_order, is_active)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.id, finalCode, value_name.trim(), Number(sequence_order) || 1, is_active ? 1 : 0]
    );
    const [[created]] = await pool.query('SELECT * FROM master_data_values WHERE id = ?', [
      result.insertId,
    ]);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Value code already exists for this master data' });
    }
    console.error('Master data value create error:', err);
    res.status(500).json({ error: 'Failed to create value' });
  }
});

router.put('/:id/values/:valueId', authenticate, async (req, res) => {
  try {
    const { value_code, value_name, sequence_order = 1, is_active = 1 } = req.body || {};
    if (!value_name || !value_name.trim()) {
      return res.status(400).json({ error: 'Value name is required' });
    }
    const finalCode = value_code && value_code.trim() ? toCode(value_code) : toCode(value_name);
    const pool = getPool();
    await pool.query(
      `UPDATE master_data_values
       SET value_code = ?, value_name = ?, sequence_order = ?, is_active = ?
       WHERE id = ? AND master_data_id = ?`,
      [
        finalCode,
        value_name.trim(),
        Number(sequence_order) || 1,
        is_active ? 1 : 0,
        req.params.valueId,
        req.params.id,
      ]
    );
    const [[updated]] = await pool.query('SELECT * FROM master_data_values WHERE id = ?', [
      req.params.valueId,
    ]);
    if (!updated) return res.status(404).json({ error: 'Value not found' });
    res.json(updated);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Value code already exists for this master data' });
    }
    console.error('Master data value update error:', err);
    res.status(500).json({ error: 'Failed to update value' });
  }
});

module.exports = router;
