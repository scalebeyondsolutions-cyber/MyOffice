import fs from 'fs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { DEFAULT_PAGES } from './seedData.js';

dotenv.config();

async function migrateV2() {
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
  console.log(`Connected to ${dbName} on ${host}:${port}`);

  // 1. Add is_reporting_manager column to employees if missing
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'employees' AND COLUMN_NAME = 'is_reporting_manager'`,
    [dbName]
  );
  if (!cols.length) {
    await conn.query(`ALTER TABLE employees ADD COLUMN is_reporting_manager TINYINT(1) NOT NULL DEFAULT 0`);
    console.log('Added column employees.is_reporting_manager');
  } else {
    console.log('Column employees.is_reporting_manager already exists');
  }

  // 2. Create new tables
  const statements = [
    `CREATE TABLE IF NOT EXISTS employee_reporting_managers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      employee_id INT NOT NULL,
      manager_employee_id INT NOT NULL,
      UNIQUE KEY uq_emp_mgr (employee_id, manager_employee_id),
      INDEX idx_erm_company (company_id),
      INDEX idx_erm_manager (manager_employee_id)
    )`,
    `CREATE TABLE IF NOT EXISTS attendance (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      employee_id INT NOT NULL,
      attendance_date DATE NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'Present',
      in_time VARCHAR(10) DEFAULT '09:00',
      out_time VARCHAR(10) DEFAULT '16:00',
      mode VARCHAR(30) NOT NULL DEFAULT 'Manual Entry',
      remark VARCHAR(255) DEFAULT 'Full Day',
      is_late TINYINT(1) NOT NULL DEFAULT 0,
      is_early TINYINT(1) NOT NULL DEFAULT 0,
      is_approved TINYINT(1) NOT NULL DEFAULT 0,
      approved_by INT NULL,
      approved_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_att_emp_date (company_id, employee_id, attendance_date),
      INDEX idx_att_company_date (company_id, attendance_date)
    )`,
    `CREATE TABLE IF NOT EXISTS tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      assigned_to_employee_id INT NOT NULL,
      assigned_by_user_id INT NOT NULL,
      project VARCHAR(180) DEFAULT '',
      title VARCHAR(255) NOT NULL,
      description TEXT,
      task_date DATE DEFAULT NULL,
      due_date DATE DEFAULT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'Pending',
      completed_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_tasks_company (company_id),
      INDEX idx_tasks_assigned_to (assigned_to_employee_id),
      INDEX idx_tasks_assigned_by (assigned_by_user_id)
    )`,
    `CREATE TABLE IF NOT EXISTS work_status (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      employee_id INT NULL,
      user_id INT NOT NULL,
      work_date DATE NOT NULL,
      project VARCHAR(180) DEFAULT '',
      work_done VARCHAR(255) NOT NULL,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_ws_company_date (company_id, work_date),
      INDEX idx_ws_user (user_id)
    )`,
    `CREATE TABLE IF NOT EXISTS notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      user_id INT NOT NULL,
      type VARCHAR(50) NOT NULL DEFAULT 'announcement',
      title VARCHAR(200) NOT NULL,
      message TEXT,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_notif_company_user (company_id, user_id)
    )`,
    `CREATE TABLE IF NOT EXISTS meetings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      title VARCHAR(200) NOT NULL,
      meeting_date DATE NOT NULL,
      meeting_time VARCHAR(20) DEFAULT '',
      description TEXT,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_meetings_company_date (company_id, meeting_date)
    )`,
  ];

  for (const sql of statements) {
    await conn.query(sql);
  }
  console.log('V2 tables created/verified.');

  // 3. Upsert updated Task pages (rename My Task -> Task, add Work Status)
  for (const p of DEFAULT_PAGES.filter((pg) => pg.main_menu === 'Task')) {
    await conn.execute(
      `INSERT INTO pages (main_menu, sub_menu, page_key, route_path, icon, menu_order, sub_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE main_menu=VALUES(main_menu), sub_menu=VALUES(sub_menu), route_path=VALUES(route_path), icon=VALUES(icon), menu_order=VALUES(menu_order), sub_order=VALUES(sub_order)`,
      [p.main_menu, p.sub_menu, p.page_key, p.route_path, p.icon, p.menu_order, p.sub_order]
    );
  }

  // Link task_work_status to Task module and all Administrator roles that already have Task module
  const [[taskMod]] = await conn.execute(`SELECT id FROM modules WHERE name = 'Task' LIMIT 1`);
  const [[wsPage]] = await conn.execute(`SELECT id FROM pages WHERE page_key = 'task_work_status' LIMIT 1`);
  if (taskMod && wsPage) {
    await conn.execute(`INSERT IGNORE INTO module_pages (module_id, page_id) VALUES (?, ?)`, [taskMod.id, wsPage.id]);
    const [adminRoles] = await conn.execute(
      `SELECT DISTINCT r.id FROM roles r
       JOIN company_modules cm ON cm.company_id = r.company_id
       WHERE r.name = 'Administrator' AND cm.module_id = ?`,
      [taskMod.id]
    );
    for (const r of adminRoles) {
      await conn.execute(`INSERT IGNORE INTO role_pages (role_id, page_id) VALUES (?, ?)`, [r.id, wsPage.id]);
    }
    console.log('Linked Task -> Work Status page to Task module and Administrator roles.');
  }

  await conn.end();
  console.log('V2 migration complete!');
}

migrateV2().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
