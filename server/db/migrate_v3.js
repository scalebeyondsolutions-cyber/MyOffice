import fs from 'fs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function migrateV3() {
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

  // 1. Add landing_page_id to roles
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'roles' AND COLUMN_NAME = 'landing_page_id'`,
    [dbName]
  );
  if (!cols.length) {
    await conn.query(`ALTER TABLE roles ADD COLUMN landing_page_id INT NULL`);
    console.log('Added column roles.landing_page_id');
  } else {
    console.log('Column roles.landing_page_id already exists');
  }

  // 2. Create V3 tables
  await conn.query(`
    CREATE TABLE IF NOT EXISTS financial_years (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      code VARCHAR(50) NOT NULL,
      year_label VARCHAR(50) NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_fy_company (company_id)
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      customer_id VARCHAR(40) NOT NULL,
      customer_type VARCHAR(40) NOT NULL DEFAULT 'Business',
      customer_name VARCHAR(200) NOT NULL,
      contact_person VARCHAR(150) DEFAULT '',
      mobile_number VARCHAR(30) DEFAULT '',
      alternate_mobile VARCHAR(30) DEFAULT '',
      email_address VARCHAR(150) DEFAULT '',
      address TEXT,
      city VARCHAR(120) DEFAULT '',
      district VARCHAR(120) DEFAULT '',
      state VARCHAR(120) DEFAULT '',
      pincode VARCHAR(20) DEFAULT '',
      customer_category VARCHAR(120) DEFAULT '',
      lead_source VARCHAR(60) DEFAULT 'Field Visit',
      visited_by_employee_id INT NULL,
      visit_date DATE DEFAULT NULL,
      visit_notes TEXT,
      next_visit_date DATE DEFAULT NULL,
      customer_status VARCHAR(20) NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_cust_company_code (company_id, customer_id),
      INDEX idx_cust_company (company_id)
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS projects (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      project_id VARCHAR(40) NOT NULL,
      project_name VARCHAR(200) NOT NULL,
      project_code VARCHAR(60) DEFAULT '',
      project_description TEXT,
      project_category VARCHAR(120) DEFAULT '',
      estimated_value DECIMAL(14, 2) DEFAULT 0,
      start_date DATE DEFAULT NULL,
      end_date DATE DEFAULT NULL,
      project_status VARCHAR(20) NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_proj_company_code (company_id, project_id),
      INDEX idx_proj_company (company_id)
    )
  `);
  console.log('Created/verified financial_years, customers, and projects tables.');

  // 3. Seed Customer Category & Project Category master data for existing companies
  const [companies] = await conn.query(`SELECT id FROM companies`);
  const seeds = [
    {
      name: 'Customer Category',
      description: 'Categories for CRM customers',
      values: ['Corporate', 'SME', 'Educational Institution', 'Retail', 'Healthcare', 'Government'],
    },
    {
      name: 'Project Category',
      description: 'Categories for CRM projects',
      values: ['Digital Marketing', 'Website Development', 'Software Development', 'ERP Solution', 'Branding & Design', 'Social Media Marketing'],
    },
  ];

  for (const c of companies) {
    for (const s of seeds) {
      await conn.execute(
        `INSERT IGNORE INTO master_data (company_id, name, description, is_active) VALUES (?, ?, ?, 1)`,
        [c.id, s.name, s.description]
      );
      const [[md]] = await conn.execute(
        `SELECT id FROM master_data WHERE company_id = ? AND name = ? LIMIT 1`,
        [c.id, s.name]
      );
      if (md) {
        const [[cnt]] = await conn.execute(
          `SELECT COUNT(*) AS total FROM master_data_values WHERE master_data_id = ?`,
          [md.id]
        );
        if (Number(cnt.total) === 0) {
          let seq = 1;
          for (const v of s.values) {
            const vCode = v.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
            await conn.execute(
              `INSERT INTO master_data_values (company_id, master_data_id, value_code, value_name, sequence_order, is_active)
               VALUES (?, ?, ?, ?, ?, 1)`,
              [c.id, md.id, vCode, v, seq++]
            );
          }
        }
      }
    }
  }
  console.log('Seeded Customer Category & Project Category master data for existing companies.');

  await conn.end();
  console.log('V3 migration complete!');
}

migrateV3().catch((err) => {
  console.error('V3 migration failed:', err);
  process.exit(1);
});
