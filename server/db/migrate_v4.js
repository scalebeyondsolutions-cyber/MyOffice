import fs from 'fs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function migrateV4() {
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
    `CREATE TABLE IF NOT EXISTS leads (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      lead_id VARCHAR(40) NOT NULL,
      customer_id INT NULL,
      project_id INT NULL,
      lead_title VARCHAR(220) NOT NULL,
      lead_description TEXT,
      requirement_details TEXT,
      estimated_budget DECIMAL(14, 2) DEFAULT 0,
      expected_closing_date DATE DEFAULT NULL,
      lead_priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
      lead_source VARCHAR(80) DEFAULT 'Field Visit',
      created_by_employee_id INT NULL,
      assigned_to_employee_id INT NULL,
      lead_status VARCHAR(40) NOT NULL DEFAULT 'New',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_lead_company_code (company_id, lead_id),
      INDEX idx_leads_company (company_id),
      INDEX idx_leads_customer (customer_id)
    )`,
    `CREATE TABLE IF NOT EXISTS followups (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      followup_id VARCHAR(40) NOT NULL,
      lead_id INT NOT NULL,
      telecaller_employee_id INT NULL,
      followup_date DATE NOT NULL,
      followup_time VARCHAR(10) DEFAULT '',
      followup_mode VARCHAR(40) DEFAULT 'Phone',
      contact_status VARCHAR(40) DEFAULT 'Connected',
      customer_response VARCHAR(40) DEFAULT 'Interested',
      discussion_notes TEXT,
      next_followup_date DATE DEFAULT NULL,
      next_followup_time VARCHAR(10) DEFAULT '',
      followup_status VARCHAR(30) DEFAULT 'Pending',
      lead_status VARCHAR(40) DEFAULT 'Contacted',
      remarks TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_fu_company_date (company_id, followup_date),
      INDEX idx_fu_lead (lead_id)
    )`,
    `CREATE TABLE IF NOT EXISTS clients (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      client_id VARCHAR(40) NOT NULL,
      client_type VARCHAR(40) NOT NULL DEFAULT 'Business',
      client_name VARCHAR(200) NOT NULL,
      contact_person VARCHAR(150) DEFAULT '',
      mobile_number VARCHAR(30) DEFAULT '',
      alternate_mobile VARCHAR(30) DEFAULT '',
      email_address VARCHAR(150) DEFAULT '',
      address TEXT,
      city VARCHAR(120) DEFAULT '',
      district VARCHAR(120) DEFAULT '',
      state VARCHAR(120) DEFAULT '',
      pincode VARCHAR(20) DEFAULT '',
      customer_status VARCHAR(20) NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_client_company_code (company_id, client_id),
      INDEX idx_clients_company (company_id)
    )`,
    `CREATE TABLE IF NOT EXISTS client_contacts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      client_id INT NOT NULL,
      contact_name VARCHAR(150) NOT NULL,
      designation VARCHAR(120) DEFAULT '',
      mobile_number VARCHAR(30) DEFAULT '',
      email_id VARCHAR(150) DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_cc_client (client_id)
    )`,
    `CREATE TABLE IF NOT EXISTS services (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      code VARCHAR(60) NOT NULL,
      hsn_code VARCHAR(60) DEFAULT '',
      service_name VARCHAR(220) NOT NULL,
      gst_percent DECIMAL(6, 2) DEFAULT 0,
      sgst_percent DECIMAL(6, 2) DEFAULT 0,
      cgst_percent DECIMAL(6, 2) DEFAULT 0,
      description TEXT,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_services_company (company_id)
    )`,
    `CREATE TABLE IF NOT EXISTS invoices (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      client_id INT NOT NULL,
      invoice_no VARCHAR(60) NOT NULL,
      invoice_date DATE NOT NULL,
      subtotal DECIMAL(14, 2) DEFAULT 0,
      cgst_total DECIMAL(14, 2) DEFAULT 0,
      sgst_total DECIMAL(14, 2) DEFAULT 0,
      gst_total DECIMAL(14, 2) DEFAULT 0,
      grand_total DECIMAL(14, 2) DEFAULT 0,
      paid_total DECIMAL(14, 2) DEFAULT 0,
      status VARCHAR(30) DEFAULT 'Unpaid',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_inv_company_no (company_id, invoice_no),
      INDEX idx_inv_company (company_id),
      INDEX idx_inv_client (client_id)
    )`,
    `CREATE TABLE IF NOT EXISTS invoice_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      invoice_id INT NOT NULL,
      service_id INT NULL,
      service_name VARCHAR(220) NOT NULL,
      hsn_code VARCHAR(60) DEFAULT '',
      quantity DECIMAL(12, 2) DEFAULT 1,
      tax_mode VARCHAR(30) DEFAULT 'Excluding GST',
      entered_amount DECIMAL(14, 2) DEFAULT 0,
      gst_percent DECIMAL(6, 2) DEFAULT 0,
      cgst_percent DECIMAL(6, 2) DEFAULT 0,
      sgst_percent DECIMAL(6, 2) DEFAULT 0,
      taxable_amount DECIMAL(14, 2) DEFAULT 0,
      cgst_amount DECIMAL(14, 2) DEFAULT 0,
      sgst_amount DECIMAL(14, 2) DEFAULT 0,
      line_total DECIMAL(14, 2) DEFAULT 0,
      INDEX idx_ii_invoice (invoice_id)
    )`,
    `CREATE TABLE IF NOT EXISTS quotations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      client_id INT NOT NULL,
      quotation_no VARCHAR(60) NOT NULL,
      quotation_date DATE NOT NULL,
      subtotal DECIMAL(14, 2) DEFAULT 0,
      cgst_total DECIMAL(14, 2) DEFAULT 0,
      sgst_total DECIMAL(14, 2) DEFAULT 0,
      gst_total DECIMAL(14, 2) DEFAULT 0,
      grand_total DECIMAL(14, 2) DEFAULT 0,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_quot_company_no (company_id, quotation_no),
      INDEX idx_quot_company (company_id),
      INDEX idx_quot_client (client_id)
    )`,
    `CREATE TABLE IF NOT EXISTS quotation_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      quotation_id INT NOT NULL,
      service_id INT NULL,
      service_name VARCHAR(220) NOT NULL,
      hsn_code VARCHAR(60) DEFAULT '',
      quantity DECIMAL(12, 2) DEFAULT 1,
      tax_mode VARCHAR(30) DEFAULT 'Excluding GST',
      entered_amount DECIMAL(14, 2) DEFAULT 0,
      gst_percent DECIMAL(6, 2) DEFAULT 0,
      cgst_percent DECIMAL(6, 2) DEFAULT 0,
      sgst_percent DECIMAL(6, 2) DEFAULT 0,
      taxable_amount DECIMAL(14, 2) DEFAULT 0,
      cgst_amount DECIMAL(14, 2) DEFAULT 0,
      sgst_amount DECIMAL(14, 2) DEFAULT 0,
      line_total DECIMAL(14, 2) DEFAULT 0,
      INDEX idx_qi_quotation (quotation_id)
    )`,
    `CREATE TABLE IF NOT EXISTS payments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      invoice_id INT NOT NULL,
      client_id INT NOT NULL,
      payment_date DATE NOT NULL,
      payment_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
      payment_mode VARCHAR(50) NOT NULL DEFAULT 'Bank Transfer',
      ref_no VARCHAR(120) DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_pay_company (company_id),
      INDEX idx_pay_invoice (invoice_id),
      INDEX idx_pay_client (client_id)
    )`,
    `CREATE TABLE IF NOT EXISTS expenses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      company_id INT NOT NULL,
      expense_type VARCHAR(150) NOT NULL,
      expense_date DATE NOT NULL,
      vendor_name VARCHAR(200) DEFAULT '',
      vendor_no VARCHAR(40) DEFAULT '',
      gst_no VARCHAR(50) DEFAULT '',
      bill_no VARCHAR(80) DEFAULT '',
      amount DECIMAL(14, 2) DEFAULT 0,
      gst_amount DECIMAL(14, 2) DEFAULT 0,
      total_amount DECIMAL(14, 2) DEFAULT 0,
      paid_amount DECIMAL(14, 2) DEFAULT 0,
      pending_amount DECIMAL(14, 2) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_exp_company (company_id)
    )`,
  ];

  for (const sql of tables) {
    await conn.query(sql);
  }
  console.log('V4 tables created/verified successfully!');
  await conn.end();
}

migrateV4().catch((err) => {
  console.error('V4 migration failed:', err);
  process.exit(1);
});
