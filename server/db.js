const mysql = require('mysql2/promise');

let pool;

function getPool() {
  if (!pool) {
    const useSSL =
      process.env.DB_SSL === 'true' ||
      process.env.DB_SSL === '1' ||
      (process.env.DB_HOST && process.env.DB_HOST.includes('tidbcloud.com'));

    pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || (useSSL ? 4000 : 3306)),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'myoffice',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      ssl: useSSL ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
      dateStrings: true,
    });
  }
  return pool;
}

module.exports = { getPool };
