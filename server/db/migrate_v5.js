import fs from 'fs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function migrateV5() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'smarterp';

  const config = { host, port, user, password, database: dbName, multipleStatements: true };
  if (process.env.DB_SSL === 'true') {
    config.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
    if (process.env.DB_SSL_CA && fs.existsSync(process.env.DB_SSL_CA)) {
      config.ssl.ca = fs.readFileSync(process.env.DB_SSL_CA);
    }
  }

  const conn = await mysql.createConnection(config);
  console.log(`Connected to ${dbName}`);

  const tables = [
    `CREATE TABLE IF NOT EXISTS teams (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      name VARCHAR(150) NOT NULL,
      description VARCHAR(255) DEFAULT '',
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_teams_company (company_id)
    )`,
    `CREATE TABLE IF NOT EXISTS team_members (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      team_id INT NOT NULL,
      employee_id INT NOT NULL,
      UNIQUE KEY uq_team_emp (team_id, employee_id),
      INDEX idx_tm_team (team_id),
      INDEX idx_tm_company (company_id)
    )`,
    `CREATE TABLE IF NOT EXISTS chat_threads (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      team_id INT NULL,
      is_group TINYINT(1) NOT NULL DEFAULT 0,
      name VARCHAR(180) DEFAULT '',
      created_by_user_id INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_ct_company (company_id),
      INDEX idx_ct_team (team_id)
    )`,
    `CREATE TABLE IF NOT EXISTS chat_participants (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      thread_id INT NOT NULL,
      user_id INT NOT NULL,
      UNIQUE KEY uq_cp_thread_user (thread_id, user_id),
      INDEX idx_cp_user (user_id),
      INDEX idx_cp_thread (thread_id)
    )`,
    `CREATE TABLE IF NOT EXISTS chat_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      thread_id INT NOT NULL,
      sender_user_id INT NOT NULL,
      body TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_cm_thread (thread_id)
    )`,
    `CREATE TABLE IF NOT EXISTS employee_targets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      employee_id INT NOT NULL,
      target_year INT NOT NULL,
      target_month INT NOT NULL,
      target_amount DECIMAL(14, 2) DEFAULT 0,
      achieved_amount DECIMAL(14, 2) DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_emp_year_month (company_id, employee_id, target_year, target_month),
      INDEX idx_et_company_year (company_id, target_year)
    )`,
  ];

  for (const sql of tables) {
    await conn.query(sql);
  }
  console.log('V5 tables created/verified successfully!');
  await conn.end();
}

migrateV5().catch((err) => {
  console.error('V5 migration failed:', err);
  process.exit(1);
});
