const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const MENU_TREE = [
  {
    name: 'System settings',
    code: 'system_settings',
    icon: 'Settings',
    children: [
      { name: 'Master Data', code: 'master_data', path: '/system/master-data', icon: 'Database' },
      { name: 'App settings', code: 'app_settings', path: '/system/app-settings', icon: 'Sliders' },
      { name: 'Roles', code: 'roles', path: '/system/roles', icon: 'Shield' },
      { name: 'Users', code: 'users', path: '/system/users', icon: 'Users' },
      { name: 'Holidays', code: 'holidays', path: '/system/holidays', icon: 'CalendarOff' },
      { name: 'Events', code: 'events', path: '/system/events', icon: 'CalendarDays' },
    ],
  },
  {
    name: 'Employee',
    code: 'employee',
    icon: 'UserCheck',
    children: [
      { name: 'Add Employee', code: 'add_employee', path: '/employee/add', icon: 'UserPlus' },
      { name: 'Employees', code: 'employees', path: '/employee/list', icon: 'Users' },
    ],
  },
  {
    name: 'Task',
    code: 'task',
    icon: 'CheckSquare',
    children: [
      { name: 'Assign Task', code: 'assign_task', path: '/task/assign', icon: 'ClipboardPlus' },
      { name: 'Task', code: 'my_task', path: '/task/my', icon: 'ListChecks' },
      { name: 'Work Status', code: 'task_work_status', path: '/task/work-status', icon: 'Activity' },
      { name: 'Reports', code: 'task_reports', path: '/task/reports', icon: 'BarChart3' },
    ],
  },
  {
    name: 'CRM',
    code: 'crm',
    icon: 'Briefcase',
    children: [
      { name: 'Client', code: 'crm_client', path: '/crm/client', icon: 'Building2' },
      { name: 'Service', code: 'crm_service', path: '/crm/service', icon: 'Wrench' },
      { name: 'Project', code: 'crm_project', path: '/crm/project', icon: 'FolderKanban' },
      { name: 'Lead', code: 'crm_lead', path: '/crm/lead', icon: 'Target' },
    ],
  },
  {
    name: 'Attendance',
    code: 'attendance',
    icon: 'Clock',
    children: [
      { name: 'Employee Attendance', code: 'employee_attendance', path: '/attendance/employees', icon: 'ClipboardCheck' },
      { name: 'Monthly View', code: 'attendance_monthly', path: '/attendance/monthly', icon: 'CalendarRange' },
      { name: 'Settings', code: 'attendance_settings', path: '/attendance/settings', icon: 'Settings2' },
    ],
  },
  {
    name: 'Sales',
    code: 'sales',
    icon: 'Receipt',
    children: [
      { name: 'GST Invoice', code: 'gst_invoice', path: '/sales/gst-invoice', icon: 'FileSpreadsheet' },
      { name: 'Invoice', code: 'invoice', path: '/sales/invoice', icon: 'FileText' },
      { name: 'Payment', code: 'payment', path: '/sales/payment', icon: 'CreditCard' },
      { name: 'Report', code: 'sales_report', path: '/sales/report', icon: 'TrendingUp' },
    ],
  },
  {
    name: 'Employee Portal',
    code: 'employee_portal',
    icon: 'LayoutDashboard',
    children: [
      { name: 'My Task', code: 'portal_my_task', path: '/portal/my-task', icon: 'ListTodo' },
      { name: 'My Attendance', code: 'portal_my_attendance', path: '/portal/my-attendance', icon: 'UserCheck' },
      { name: 'My Work Status', code: 'portal_work_status', path: '/portal/my-work-status', icon: 'Activity' },
      { name: 'Notification', code: 'portal_notification', path: '/portal/notification', icon: 'Bell' },
      { name: 'Company Calendar', code: 'portal_calendar', path: '/portal/company-calendar', icon: 'Calendar' },
      { name: 'Message', code: 'portal_message', path: '/portal/message', icon: 'MessageSquare' },
      { name: 'My Salary Slip', code: 'portal_salary_slip', path: '/portal/my-salary-slip', icon: 'Wallet' },
    ],
  },
];

const DEFAULT_MASTER_DATA = [
  {
    name: 'Title',
    code: 'TITLE',
    description: 'Honorific titles for individuals',
    values: [
      ['MR', 'Mr.'],
      ['MRS', 'Mrs.'],
      ['MS', 'Ms.'],
      ['DR', 'Dr.'],
    ],
  },
  {
    name: 'Gender',
    code: 'GENDER',
    description: 'Gender options',
    values: [
      ['MALE', 'Male'],
      ['FEMALE', 'Female'],
      ['OTHER', 'Other'],
    ],
  },
  {
    name: 'Maritial Status',
    code: 'MARITIAL_STATUS',
    description: 'Marital status options',
    values: [
      ['SINGLE', 'Single'],
      ['MARRIED', 'Married'],
      ['DIVORCED', 'Divorced'],
      ['WIDOWED', 'Widowed'],
    ],
  },
  {
    name: 'Blood Group',
    code: 'BLOOD_GROUP',
    description: 'Blood group classification',
    values: [
      ['A_POS', 'A+'],
      ['A_NEG', 'A-'],
      ['B_POS', 'B+'],
      ['B_NEG', 'B-'],
      ['AB_POS', 'AB+'],
      ['AB_NEG', 'AB-'],
      ['O_POS', 'O+'],
      ['O_NEG', 'O-'],
    ],
  },
  {
    name: 'Employee Category',
    code: 'EMPLOYEE_CATEGORY',
    description: 'Categories for employee grouping',
    values: [
      ['PERMANENT', 'Permanent'],
      ['CONTRACT', 'Contract'],
      ['CONSULTANT', 'Consultant'],
    ],
  },
  {
    name: 'Religion',
    code: 'RELIGION',
    description: 'Religion categories',
    values: [
      ['HINDU', 'Hindu'],
      ['MUSLIM', 'Muslim'],
      ['CHRISTIAN', 'Christian'],
      ['SIKH', 'Sikh'],
      ['OTHER', 'Other'],
    ],
  },
  {
    name: 'Designation',
    code: 'DESIGNATION',
    description: 'Job titles and designations',
    values: [
      ['MD', 'Managing Director'],
      ['MGR', 'Manager'],
      ['TL', 'Team Lead'],
      ['SE', 'Software Engineer'],
      ['HR_EXEC', 'HR Executive'],
      ['ACC', 'Accountant'],
    ],
  },
  {
    name: 'Department',
    code: 'DEPARTMENT',
    description: 'Organization departments',
    values: [
      ['MGMT', 'Management'],
      ['ENG', 'Engineering'],
      ['HR', 'Human Resources'],
      ['FIN', 'Finance & Accounts'],
      ['SALES', 'Sales & Marketing'],
      ['OPS', 'Operations'],
    ],
  },
  {
    name: 'Employment Status',
    code: 'EMPLOYMENT_STATUS',
    description: 'Current employment status',
    values: [
      ['JOINED', 'Joined'],
      ['RELIEVED', 'Relieved'],
    ],
  },
  {
    name: 'Mode of Employment',
    code: 'MODE_OF_EMPLOYMENT',
    description: 'Employment engagement modes',
    values: [
      ['FULL_TIME', 'Full Time'],
      ['PROBATION', 'Probation'],
      ['PART_TIME', 'Part-time'],
      ['INTERN', 'Intern'],
    ],
  },
  {
    name: 'Subject Type',
    code: 'SUBJECT_TYPE',
    description: 'Subject classification types',
    values: [
      ['THEORY', 'Theory'],
      ['PRACTICAL', 'Practical'],
    ],
  },
  {
    name: 'Religion Values',
    code: 'RELIGION_VALUES',
    description: 'Extended religion values',
    values: [
      ['GEN', 'General'],
      ['OTHER', 'Other'],
    ],
  },
  {
    name: 'Admission Status',
    code: 'ADMISSION_STATUS',
    description: 'Status values for admissions',
    values: [
      ['PENDING', 'Pending'],
      ['APPROVED', 'Approved'],
      ['REJECTED', 'Rejected'],
    ],
  },
  {
    name: 'Fee Category',
    code: 'FEE_CATEGORY',
    description: 'Fee classification categories',
    values: [
      ['REGULAR', 'Regular'],
      ['SCHOLARSHIP', 'Scholarship'],
      ['CONCESSION', 'Concession'],
    ],
  },
];

async function initDB() {
  const useSSL =
    process.env.DB_SSL === 'true' ||
    process.env.DB_SSL === '1' ||
    (process.env.DB_HOST && process.env.DB_HOST.includes('tidbcloud.com'));

  const dbName = process.env.DB_NAME || 'myoffice';

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || (useSSL ? 4000 : 3306)),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    ssl: useSSL ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  });

  console.log(`Connected to database server. Ensuring database "${dbName}" exists...`);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  await conn.query(`USE \`${dbName}\``);

  const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf8');
  const statements = schemaSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const stmt of statements) {
    await conn.query(stmt);
  }

  // Safe schema upgrades for existing databases
  async function ensureColumn(table, column, definition) {
    const [cols] = await conn.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [dbName, table, column]
    );
    if (cols.length === 0) {
      await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN ${definition}`);
      console.log(`Added column ${table}.${column}`);
    }
  }

  await ensureColumn('employees', 'is_reporting_manager', 'is_reporting_manager TINYINT(1) NOT NULL DEFAULT 0');
  await ensureColumn('events', 'event_type', "event_type ENUM('Event', 'Meeting') NOT NULL DEFAULT 'Event'");
  await ensureColumn('attendance', 'mode', "mode ENUM('Mobile App', 'Manual Entry', 'Web Portal') NOT NULL DEFAULT 'Manual Entry'");
  await ensureColumn('attendance', 'remarks', 'remarks VARCHAR(255) NULL');
  await ensureColumn('attendance', 'is_late', 'is_late TINYINT(1) NOT NULL DEFAULT 0');
  await ensureColumn('attendance', 'is_early', 'is_early TINYINT(1) NOT NULL DEFAULT 0');
  await ensureColumn('attendance', 'is_approved', 'is_approved TINYINT(1) NOT NULL DEFAULT 0');
  await ensureColumn('attendance', 'approved_by', 'approved_by INT NULL');
  await ensureColumn('attendance', 'approved_at', 'approved_at DATETIME NULL');
  await ensureColumn('messages', 'recipient_user_id', 'recipient_user_id INT NULL');
  await ensureColumn('messages', 'is_read', 'is_read TINYINT(1) NOT NULL DEFAULT 0');
  await conn.query(
    "ALTER TABLE attendance MODIFY COLUMN status ENUM('Present', 'Late', 'Absent', 'Half Day', 'OD') NOT NULL DEFAULT 'Present'"
  );

  console.log('Schema initialized.');

  // App Settings
  const [settingsRows] = await conn.query('SELECT id FROM app_settings LIMIT 1');
  if (settingsRows.length === 0) {
    await conn.query(
      `INSERT INTO app_settings (company_name, description, address, city, pincode)
       VALUES (?, ?, ?, ?, ?)`,
      ['MyOffice', 'Integrated Office & Employee Management System', '123 Business Park', 'Chennai', '600001']
    );
    console.log('Default app settings created.');
  }

  // Menus
  let order = 1;
  const menuIdByCode = {};
  for (const main of MENU_TREE) {
    await conn.query(
      `INSERT INTO menus (parent_id, name, code, path, icon, sequence_order, is_active)
       VALUES (NULL, ?, ?, NULL, ?, ?, 1)
       ON DUPLICATE KEY UPDATE name = VALUES(name), icon = VALUES(icon), sequence_order = VALUES(sequence_order)`,
      [main.name, main.code, main.icon, order++]
    );
    const [[mainRow]] = await conn.query('SELECT id FROM menus WHERE code = ?', [main.code]);
    menuIdByCode[main.code] = mainRow.id;

    let subOrder = 1;
    for (const sub of main.children) {
      await conn.query(
        `INSERT INTO menus (parent_id, name, code, path, icon, sequence_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE parent_id = VALUES(parent_id), name = VALUES(name), path = VALUES(path), icon = VALUES(icon), sequence_order = VALUES(sequence_order)`,
        [mainRow.id, sub.name, sub.code, sub.path, sub.icon, subOrder++]
      );
      const [[subRow]] = await conn.query('SELECT id FROM menus WHERE code = ?', [sub.code]);
      menuIdByCode[sub.code] = subRow.id;
    }
  }
  console.log('Menus seeded.');

  // Roles
  for (const r of [
    ['Admin', 'Full system administrator access'],
    ['HR Manager', 'Manage employees, attendance, holidays and events'],
    ['Employee', 'Standard employee portal access'],
  ]) {
    await conn.query(
      `INSERT INTO roles (name, description, is_active) VALUES (?, ?, 1)
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
      r
    );
  }
  const [[adminRole]] = await conn.query("SELECT id FROM roles WHERE name = 'Admin'");
  const [[hrRole]] = await conn.query("SELECT id FROM roles WHERE name = 'HR Manager'");
  const [[empRole]] = await conn.query("SELECT id FROM roles WHERE name = 'Employee'");

  // Grant Admin all menus
  const allMenuIds = Object.values(menuIdByCode);
  for (const menuId of allMenuIds) {
    await conn.query('INSERT IGNORE INTO role_permissions (role_id, menu_id) VALUES (?, ?)', [
      adminRole.id,
      menuId,
    ]);
  }

  // Grant HR Manager subset
  const hrMenus = [
    'employee',
    'add_employee',
    'employees',
    'attendance',
    'employee_attendance',
    'attendance_monthly',
    'employee_portal',
    'portal_my_task',
    'portal_my_attendance',
    'portal_work_status',
    'portal_notification',
    'portal_calendar',
    'portal_message',
    'portal_salary_slip',
  ];
  for (const code of hrMenus) {
    if (menuIdByCode[code]) {
      await conn.query('INSERT IGNORE INTO role_permissions (role_id, menu_id) VALUES (?, ?)', [
        hrRole.id,
        menuIdByCode[code],
      ]);
    }
  }

  // Grant Employee portal menus
  const empMenus = [
    'employee_portal',
    'portal_my_task',
    'portal_my_attendance',
    'portal_work_status',
    'portal_notification',
    'portal_calendar',
    'portal_message',
    'portal_salary_slip',
  ];
  for (const code of empMenus) {
    if (menuIdByCode[code]) {
      await conn.query('INSERT IGNORE INTO role_permissions (role_id, menu_id) VALUES (?, ?)', [
        empRole.id,
        menuIdByCode[code],
      ]);
    }
  }
  console.log('Roles & permissions seeded.');

  // Default Admin User
  const [adminUserRows] = await conn.query("SELECT id FROM users WHERE email = 'admin@myoffice.com'");
  if (adminUserRows.length === 0) {
    const hash = await bcrypt.hash('Admin@123', 10);
    await conn.query(
      `INSERT INTO users (name, email, password, role_id, is_active) VALUES (?, ?, ?, ?, 1)`,
      ['Administrator', 'admin@myoffice.com', hash, adminRole.id]
    );
    console.log('Default admin user created: admin@myoffice.com / Admin@123');
  }

  // Master Data (all 14 default entries)
  for (const md of DEFAULT_MASTER_DATA) {
    await conn.query(
      `INSERT INTO master_data (name, code, description, is_active)
       VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
      [md.name, md.code, md.description]
    );
    const [[mdRow]] = await conn.query('SELECT id FROM master_data WHERE code = ?', [md.code]);
    let seq = 1;
    for (const [vCode, vName] of md.values) {
      await conn.query(
        `INSERT INTO master_data_values (master_data_id, value_code, value_name, sequence_order, is_active)
         VALUES (?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE value_name = VALUES(value_name)`,
        [mdRow.id, vCode, vName, seq++]
      );
    }
  }
  console.log('14 default Master Data categories seeded.');

  // Sample Holidays
  const sampleHolidays = [
    ['HOL001', 'New Year Day', '2027-01-01'],
    ['HOL002', 'Republic Day', '2027-01-26'],
    ['HOL003', 'Independence Day', '2027-08-15'],
    ['HOL004', 'Gandhi Jayanti', '2027-10-02'],
    ['HOL005', 'Christmas', '2027-12-25'],
  ];
  for (const h of sampleHolidays) {
    await conn.query(
      `INSERT IGNORE INTO holidays (code, name, holiday_date, is_active) VALUES (?, ?, ?, 1)`,
      h
    );
  }

  // Sample Events
  const sampleEvents = [
    ['EVT001', 'Annual Kickoff Meet', '2027-01-08', '2027-01-09'],
    ['EVT002', 'Quarterly Town Hall', '2027-04-05', '2027-04-05'],
    ['EVT003', 'Team Outing', '2027-06-19', '2027-06-20'],
  ];
  for (const e of sampleEvents) {
    await conn.query(
      `INSERT IGNORE INTO events (code, name, from_date, to_date, is_active) VALUES (?, ?, ?, ?, 1)`,
      e
    );
  }
  console.log('Sample holidays & events seeded.');

  await conn.end();
  console.log('Database initialization complete!');
}

initDB().catch((err) => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});
