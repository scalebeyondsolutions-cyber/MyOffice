import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

let pool;

export function getPool() {
  if (!pool) {
    const config = {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'smarterp',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      dateStrings: true,
      timezone: 'Z',
    };

    if (process.env.DB_SSL === 'true') {
      config.ssl = {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true,
      };
      if (process.env.DB_SSL_CA && fs.existsSync(process.env.DB_SSL_CA)) {
        config.ssl.ca = fs.readFileSync(process.env.DB_SSL_CA);
      }
    }

    pool = mysql.createPool(config);
  }
  return pool;
}

export async function query(sql, params = []) {
  const [rows] = await getPool().execute(sql, params);
  return rows;
}
