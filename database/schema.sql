-- =====================================================================
-- MyOffice Database Schema (MySQL 8 / TiDB Cloud Compatible)
-- =====================================================================

CREATE TABLE IF NOT EXISTS organizations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  address_line_1 VARCHAR(255) DEFAULT '',
  address_line_2 VARCHAR(255) DEFAULT '',
  location VARCHAR(150) DEFAULT '',
  country VARCHAR(100) DEFAULT '',
  state VARCHAR(100) DEFAULT '',
  district VARCHAR(100) DEFAULT '',
  pincode VARCHAR(20) DEFAULT '',
  mobile_no VARCHAR(30) DEFAULT '',
  email_id VARCHAR(150) DEFAULT '',
  contact_person VARCHAR(150) DEFAULT '',
  contact_no VARCHAR(30) DEFAULT '',
  gst VARCHAR(50) DEFAULT '',
  pan VARCHAR(50) DEFAULT '',
  msme VARCHAR(50) DEFAULT '',
  logo LONGTEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS modules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT '',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  main_menu VARCHAR(100) NOT NULL,
  sub_menu VARCHAR(120) NOT NULL,
  page_key VARCHAR(120) NOT NULL UNIQUE,
  route_path VARCHAR(180) NOT NULL,
  icon VARCHAR(60) DEFAULT 'FileText',
  menu_order INT NOT NULL DEFAULT 0,
  sub_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS module_pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  module_id INT NOT NULL,
  page_id INT NOT NULL,
  UNIQUE KEY uq_module_page (module_id, page_id),
  INDEX idx_mp_module (module_id),
  INDEX idx_mp_page (page_id)
);

CREATE TABLE IF NOT EXISTS organization_modules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  organization_id INT NOT NULL,
  module_id INT NOT NULL,
  UNIQUE KEY uq_org_module (organization_id, module_id),
  INDEX idx_om_org (organization_id)
);

CREATE TABLE IF NOT EXISTS companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  organization_id INT NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  address_line_1 VARCHAR(255) DEFAULT '',
  address_line_2 VARCHAR(255) DEFAULT '',
  location VARCHAR(150) DEFAULT '',
  country VARCHAR(100) DEFAULT '',
  state VARCHAR(100) DEFAULT '',
  district VARCHAR(100) DEFAULT '',
  pincode VARCHAR(20) DEFAULT '',
  mobile_no VARCHAR(30) DEFAULT '',
  email_id VARCHAR(150) DEFAULT '',
  contact_person VARCHAR(150) DEFAULT '',
  contact_no VARCHAR(30) DEFAULT '',
  gst VARCHAR(50) DEFAULT '',
  pan VARCHAR(50) DEFAULT '',
  msme VARCHAR(50) DEFAULT '',
  license_valid_from DATE DEFAULT NULL,
  license_valid_to DATE DEFAULT NULL,
  logo LONGTEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_company_org (organization_id)
);

CREATE TABLE IF NOT EXISTS company_modules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  module_id INT NOT NULL,
  UNIQUE KEY uq_company_module (company_id, module_id),
  INDEX idx_cm_company (company_id)
);

CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) DEFAULT '',
  is_superadmin TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_roles_company (company_id)
);

CREATE TABLE IF NOT EXISTS role_pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  role_id INT NOT NULL,
  page_id INT NOT NULL,
  UNIQUE KEY uq_role_page (role_id, page_id),
  INDEX idx_rp_role (role_id)
);

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  organization_id INT NULL,
  company_id INT NULL,
  role_id INT NOT NULL,
  username VARCHAR(150) NOT NULL UNIQUE,
  email VARCHAR(150) DEFAULT '',
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(180) DEFAULT '',
  profile_image LONGTEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_company (company_id),
  INDEX idx_users_role (role_id)
);

CREATE TABLE IF NOT EXISTS app_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL UNIQUE,
  company_name VARCHAR(255) DEFAULT '',
  description TEXT,
  address TEXT,
  city VARCHAR(120) DEFAULT '',
  pincode VARCHAR(20) DEFAULT '',
  gst_no VARCHAR(50) DEFAULT '',
  msme_no VARCHAR(50) DEFAULT '',
  logo LONGTEXT,
  email_id VARCHAR(150) DEFAULT '',
  email_password VARCHAR(255) DEFAULT '',
  whatsapp_config_url VARCHAR(500) DEFAULT '',
  instagram_url VARCHAR(500) DEFAULT '',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS master_data (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  description VARCHAR(255) DEFAULT '',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_md_company (company_id),
  UNIQUE KEY uq_md_company_name (company_id, name)
);

CREATE TABLE IF NOT EXISTS master_data_values (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  master_data_id INT NOT NULL,
  value_code VARCHAR(80) NOT NULL,
  value_name VARCHAR(150) NOT NULL,
  sequence_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_mdv_master (master_data_id),
  INDEX idx_mdv_company (company_id)
);

CREATE TABLE IF NOT EXISTS holidays (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(180) NOT NULL,
  holiday_date DATE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_holidays_company (company_id)
);

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(180) NOT NULL,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_events_company (company_id)
);

CREATE TABLE IF NOT EXISTS employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  user_id INT NULL,
  emp_id VARCHAR(60) NOT NULL,
  name VARCHAR(180) NOT NULL,
  mobile VARCHAR(30) DEFAULT '',
  employee_role_id INT NULL,
  designation VARCHAR(120) DEFAULT '',
  department VARCHAR(120) DEFAULT '',
  dob DATE DEFAULT NULL,
  address TEXT,
  joining_date DATE DEFAULT NULL,
  employment_type VARCHAR(50) DEFAULT 'Full Time',
  employment_status VARCHAR(50) DEFAULT 'Joined',
  email VARCHAR(150) NOT NULL,
  image LONGTEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_emp_company (company_id),
  UNIQUE KEY uq_emp_company_code (company_id, emp_id)
);

CREATE TABLE IF NOT EXISTS employee_education (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  employee_id INT NOT NULL,
  degree VARCHAR(180) NOT NULL,
  completion_year VARCHAR(10) DEFAULT '',
  percentage VARCHAR(20) DEFAULT '',
  college VARCHAR(255) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_edu_employee (employee_id),
  INDEX idx_edu_company (company_id)
);

-- =====================================================================
-- V2 Schema Additions: Reporting Manager, Attendance, Tasks, Work Status,
-- Notifications & Meetings
-- =====================================================================

CREATE TABLE IF NOT EXISTS employee_reporting_managers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  employee_id INT NOT NULL,
  manager_employee_id INT NOT NULL,
  UNIQUE KEY uq_emp_mgr (employee_id, manager_employee_id),
  INDEX idx_erm_company (company_id),
  INDEX idx_erm_manager (manager_employee_id)
);

CREATE TABLE IF NOT EXISTS attendance (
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
);

CREATE TABLE IF NOT EXISTS tasks (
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
);

CREATE TABLE IF NOT EXISTS work_status (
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
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  user_id INT NOT NULL,
  type VARCHAR(50) NOT NULL DEFAULT 'announcement',
  title VARCHAR(200) NOT NULL,
  message TEXT,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_company_user (company_id, user_id)
);

CREATE TABLE IF NOT EXISTS meetings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  meeting_date DATE NOT NULL,
  meeting_time VARCHAR(20) DEFAULT '',
  description TEXT,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_meetings_company_date (company_id, meeting_date)
);

-- =====================================================================
-- V3 Schema Additions: Financial Years, Customers, Projects & Landing Page
-- =====================================================================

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
);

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
);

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
);
