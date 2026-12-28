CREATE TABLE IF NOT EXISTS roles (
  id BIGINT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(100) NOT NULL UNIQUE,
  pages JSON NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(150), email VARCHAR(150) UNIQUE,
  password_hash VARCHAR(255), role_id BIGINT, active BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);
CREATE TABLE IF NOT EXISTS master_data (
  id BIGINT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(150) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS master_values (
  id BIGINT PRIMARY KEY AUTO_INCREMENT, master_data_id BIGINT,
  code VARCHAR(50), name VARCHAR(150), sequence_order INT, is_active BOOLEAN DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS holidays (
  id BIGINT PRIMARY KEY AUTO_INCREMENT, code VARCHAR(50), name VARCHAR(150),
  holiday_date DATE, is_active BOOLEAN DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS events (
  id BIGINT PRIMARY KEY AUTO_INCREMENT, code VARCHAR(50), name VARCHAR(150),
  from_date DATE, to_date DATE, is_active BOOLEAN DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS app_settings (
  id TINYINT PRIMARY KEY DEFAULT 1, company_name VARCHAR(150),
  description TEXT, address TEXT, city VARCHAR(100), pincode VARCHAR(20),
  gst_no VARCHAR(50), msme_no VARCHAR(50), logo VARCHAR(255),
  email_id VARCHAR(150), email_password VARCHAR(255), whatsapp_url VARCHAR(255),
  instagram_url VARCHAR(255)
);
CREATE TABLE IF NOT EXISTS employees (
  id BIGINT PRIMARY KEY AUTO_INCREMENT, employee_id VARCHAR(50) UNIQUE,
  name VARCHAR(150), mobile VARCHAR(30), role_id BIGINT, designation VARCHAR(100),
  department VARCHAR(100), dob DATE, address TEXT, joining_date DATE,
  employment_type VARCHAR(30), employment_status VARCHAR(30), email VARCHAR(150),
  password_hash VARCHAR(255), image VARCHAR(255)
);
INSERT IGNORE INTO master_data (id,name) VALUES
(1,'Title'),(2,'Gender'),(3,'Maritial Status'),(4,'Blood Group'),
(5,'Employee Category'),(6,'Religion'),(7,'Designation'),(8,'Department'),
(9,'Employment Status'),(10,'Mode of Employment'),(11,'Subject Type'),
(12,'Religion Values'),(13,'Admission Status'),(14,'Fee Category');
