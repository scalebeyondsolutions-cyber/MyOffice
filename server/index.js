import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const pool = process.env.DB_HOST ? mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 4000),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'false' ? undefined : { rejectUnauthorized: true }
}) : null;

app.get('/api/health', async (_req, res) => {
  if (!pool) return res.json({ status: 'ok', database: 'not configured' });
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch (error) { res.status(500).json({ status: 'error', message: error.message }); }
});

app.post('/api/auth/login', (req, res) => {
  const { email } = req.body;
  res.json({ token: 'demo-token', user: { name: email?.split('@')[0] || 'Admin', email, role: 'Administrator' } });
});

app.get('/api/:resource', async (req, res) => {
  if (!pool) return res.json([]);
  const allowed = new Set(['roles', 'users', 'master_data', 'holidays', 'events', 'employees']);
  if (!allowed.has(req.params.resource)) return res.status(400).json({ error: 'Unknown resource' });
  try {
    const [rows] = await pool.query(`SELECT * FROM ${req.params.resource} LIMIT 500`);
    res.json(rows);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`MyOffice API listening on ${port}`));
