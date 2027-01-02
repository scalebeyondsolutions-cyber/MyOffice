export const DEFAULT_PAGES = [
  // System settings (menu_order: 1)
  { main_menu: 'System settings', sub_menu: 'Master Data', page_key: 'sys_master_data', route_path: '/system-settings/master-data', icon: 'Database', menu_order: 1, sub_order: 1 },
  { main_menu: 'System settings', sub_menu: 'App settings', page_key: 'sys_app_settings', route_path: '/system-settings/app-settings', icon: 'Settings', menu_order: 1, sub_order: 2 },
  { main_menu: 'System settings', sub_menu: 'Roles', page_key: 'sys_roles', route_path: '/system-settings/roles', icon: 'ShieldCheck', menu_order: 1, sub_order: 3 },
  { main_menu: 'System settings', sub_menu: 'Users', page_key: 'sys_users', route_path: '/system-settings/users', icon: 'Users', menu_order: 1, sub_order: 4 },
  { main_menu: 'System settings', sub_menu: 'Holidays', page_key: 'sys_holidays', route_path: '/system-settings/holidays', icon: 'CalendarOff', menu_order: 1, sub_order: 5 },
  { main_menu: 'System settings', sub_menu: 'Events', page_key: 'sys_events', route_path: '/system-settings/events', icon: 'CalendarDays', menu_order: 1, sub_order: 6 },
  { main_menu: 'System settings', sub_menu: 'Financial Year', page_key: 'sys_financial_year', route_path: '/system-settings/financial-year', icon: 'CalendarRange', menu_order: 1, sub_order: 7 },
  { main_menu: 'System settings', sub_menu: 'Print Templates', page_key: 'sys_print_templates', route_path: '/system-settings/print-templates', icon: 'Printer', menu_order: 1, sub_order: 8 },

  // HR & Payroll (menu_order: 2)
  { main_menu: 'HR & Payroll', sub_menu: 'Employee Dashboard', page_key: 'hr_dashboard', route_path: '/hr-payroll/dashboard', icon: 'LayoutDashboard', menu_order: 2, sub_order: 1 },
  { main_menu: 'HR & Payroll', sub_menu: 'Employees', page_key: 'hr_employees', route_path: '/hr-payroll/employees', icon: 'UserSquare2', menu_order: 2, sub_order: 2 },
  { main_menu: 'HR & Payroll', sub_menu: 'Payroll', page_key: 'hr_payroll', route_path: '/hr-payroll/payroll', icon: 'Wallet', menu_order: 2, sub_order: 3 },
  { main_menu: 'HR & Payroll', sub_menu: 'Salary Slip', page_key: 'hr_salary_slip', route_path: '/hr-payroll/salary-slip', icon: 'Receipt', menu_order: 2, sub_order: 4 },
  { main_menu: 'HR & Payroll', sub_menu: 'Reports', page_key: 'hr_reports', route_path: '/hr-payroll/reports', icon: 'BarChart3', menu_order: 2, sub_order: 5 },
  { main_menu: 'HR & Payroll', sub_menu: 'Employee Performance', page_key: 'hr_performance', route_path: '/hr-payroll/performance', icon: 'TrendingUp', menu_order: 2, sub_order: 6 },
  { main_menu: 'HR & Payroll', sub_menu: 'Team Management', page_key: 'hr_team_management', route_path: '/hr-payroll/team-management', icon: 'UsersRound', menu_order: 2, sub_order: 7 },
  { main_menu: 'HR & Payroll', sub_menu: 'Target Management', page_key: 'hr_target_management', route_path: '/hr-payroll/target-management', icon: 'Target', menu_order: 2, sub_order: 8 },

  // Task (menu_order: 3)
  { main_menu: 'Task', sub_menu: 'Assign Task', page_key: 'task_assign', route_path: '/task/assign-task', icon: 'ListPlus', menu_order: 3, sub_order: 1 },
  { main_menu: 'Task', sub_menu: 'Task', page_key: 'task_my_task', route_path: '/task/my-task', icon: 'CheckSquare', menu_order: 3, sub_order: 2 },
  { main_menu: 'Task', sub_menu: 'Work Status', page_key: 'task_work_status', route_path: '/task/work-status', icon: 'Activity', menu_order: 3, sub_order: 3 },
  { main_menu: 'Task', sub_menu: 'Reports', page_key: 'task_reports', route_path: '/task/reports', icon: 'BarChart3', menu_order: 3, sub_order: 4 },

  // Telecalling & Follow Up (menu_order: 4)
  { main_menu: 'Telecalling & Follow Up', sub_menu: 'Telecalling Dashboard', page_key: 'tele_dashboard', route_path: '/telecalling/dashboard', icon: 'LayoutDashboard', menu_order: 4, sub_order: 1 },
  { main_menu: 'Telecalling & Follow Up', sub_menu: 'Todays Follow Up', page_key: 'tele_todays', route_path: '/telecalling/todays-follow-up', icon: 'PhoneCall', menu_order: 4, sub_order: 2 },
  { main_menu: 'Telecalling & Follow Up', sub_menu: 'Pending Follow Up', page_key: 'tele_pending', route_path: '/telecalling/pending-follow-up', icon: 'PhoneMissed', menu_order: 4, sub_order: 3 },
  { main_menu: 'Telecalling & Follow Up', sub_menu: 'Follow Up History', page_key: 'tele_history', route_path: '/telecalling/follow-up-history', icon: 'History', menu_order: 4, sub_order: 4 },
  { main_menu: 'Telecalling & Follow Up', sub_menu: 'Call Reports', page_key: 'tele_reports', route_path: '/telecalling/call-reports', icon: 'BarChart3', menu_order: 4, sub_order: 5 },

  // Lead Management (menu_order: 5)
  { main_menu: 'Lead Management', sub_menu: 'Lead Dashboard', page_key: 'lead_dashboard', route_path: '/leads/dashboard', icon: 'LayoutDashboard', menu_order: 5, sub_order: 1 },
  { main_menu: 'Lead Management', sub_menu: 'Add New Lead', page_key: 'lead_add', route_path: '/leads/add-new-lead', icon: 'UserPlus', menu_order: 5, sub_order: 2 },
  { main_menu: 'Lead Management', sub_menu: 'Lead Assignment', page_key: 'lead_assignment', route_path: '/leads/lead-assignment', icon: 'UserCog', menu_order: 5, sub_order: 3 },
  { main_menu: 'Lead Management', sub_menu: 'My Leads', page_key: 'lead_my_leads', route_path: '/leads/my-leads', icon: 'Contact', menu_order: 5, sub_order: 4 },
  { main_menu: 'Lead Management', sub_menu: 'Unassigned Leads', page_key: 'lead_unassigned', route_path: '/leads/unassigned-leads', icon: 'Users', menu_order: 5, sub_order: 5 },
  { main_menu: 'Lead Management', sub_menu: 'Transfer Leads', page_key: 'lead_transfer', route_path: '/leads/transfer-leads', icon: 'ArrowLeftRight', menu_order: 5, sub_order: 6 },

  // CRM (menu_order: 6)
  { main_menu: 'CRM', sub_menu: 'Customer', page_key: 'crm_customer', route_path: '/crm/customer', icon: 'Building2', menu_order: 6, sub_order: 1 },
  { main_menu: 'CRM', sub_menu: 'Service / Products', page_key: 'crm_services', route_path: '/crm/services-products', icon: 'Package', menu_order: 6, sub_order: 2 },
  { main_menu: 'CRM', sub_menu: 'Project', page_key: 'crm_project', route_path: '/crm/project', icon: 'FolderKanban', menu_order: 6, sub_order: 3 },
  { main_menu: 'CRM', sub_menu: 'Lead', page_key: 'crm_lead', route_path: '/crm/lead', icon: 'Magnet', menu_order: 6, sub_order: 4 },
  { main_menu: 'CRM', sub_menu: 'Call Tracking', page_key: 'crm_call_tracking', route_path: '/crm/call-tracking', icon: 'Phone', menu_order: 6, sub_order: 5 },

  // Attendance (menu_order: 7)
  { main_menu: 'Attendance', sub_menu: 'Employee Attendance', page_key: 'att_employee', route_path: '/attendance/employee-attendance', icon: 'Clock', menu_order: 7, sub_order: 1 },
  { main_menu: 'Attendance', sub_menu: 'Monthly View', page_key: 'att_monthly', route_path: '/attendance/monthly-view', icon: 'Calendar', menu_order: 7, sub_order: 2 },
  { main_menu: 'Attendance', sub_menu: 'Settings', page_key: 'att_settings', route_path: '/attendance/settings', icon: 'Settings2', menu_order: 7, sub_order: 3 },
  { main_menu: 'Attendance', sub_menu: 'Report', page_key: 'att_report', route_path: '/attendance/report', icon: 'BarChart3', menu_order: 7, sub_order: 4 },

  // Sales (menu_order: 8)
  { main_menu: 'Sales', sub_menu: 'Client', page_key: 'sales_client', route_path: '/sales/client', icon: 'Handshake', menu_order: 8, sub_order: 1 },
  { main_menu: 'Sales', sub_menu: 'Quotation', page_key: 'sales_quotation', route_path: '/sales/quotation', icon: 'FileSpreadsheet', menu_order: 8, sub_order: 2 },
  { main_menu: 'Sales', sub_menu: 'GST Invoice', page_key: 'sales_gst_invoice', route_path: '/sales/gst-invoice', icon: 'FileCheck2', menu_order: 8, sub_order: 3 },
  { main_menu: 'Sales', sub_menu: 'Invoice', page_key: 'sales_invoice', route_path: '/sales/invoice', icon: 'ReceiptText', menu_order: 8, sub_order: 4 },
  { main_menu: 'Sales', sub_menu: 'Payment', page_key: 'sales_payment', route_path: '/sales/payment', icon: 'CreditCard', menu_order: 8, sub_order: 5 },
  { main_menu: 'Sales', sub_menu: 'Report', page_key: 'sales_report', route_path: '/sales/report', icon: 'BarChart3', menu_order: 8, sub_order: 6 },

  // Accounts (menu_order: 9)
  { main_menu: 'Accounts', sub_menu: 'Expense', page_key: 'acc_expense', route_path: '/accounts/expense', icon: 'TrendingDown', menu_order: 9, sub_order: 1 },
  { main_menu: 'Accounts', sub_menu: 'Income', page_key: 'acc_income', route_path: '/accounts/income', icon: 'TrendingUp', menu_order: 9, sub_order: 2 },
  { main_menu: 'Accounts', sub_menu: 'Balance Sheet', page_key: 'acc_balance_sheet', route_path: '/accounts/balance-sheet', icon: 'Scale', menu_order: 9, sub_order: 3 },

  // Employee Portal (menu_order: 10)
  { main_menu: 'Employee Portal', sub_menu: 'My Task', page_key: 'emp_my_task', route_path: '/employee-portal/my-task', icon: 'CheckSquare', menu_order: 10, sub_order: 1 },
  { main_menu: 'Employee Portal', sub_menu: 'My Attendance', page_key: 'emp_my_attendance', route_path: '/employee-portal/my-attendance', icon: 'Clock', menu_order: 10, sub_order: 2 },
  { main_menu: 'Employee Portal', sub_menu: 'My Work Status', page_key: 'emp_my_work_status', route_path: '/employee-portal/my-work-status', icon: 'Activity', menu_order: 10, sub_order: 3 },
  { main_menu: 'Employee Portal', sub_menu: 'Notification', page_key: 'emp_notification', route_path: '/employee-portal/notification', icon: 'Bell', menu_order: 10, sub_order: 4 },
  { main_menu: 'Employee Portal', sub_menu: 'Company Calendar', page_key: 'emp_calendar', route_path: '/employee-portal/company-calendar', icon: 'Calendar', menu_order: 10, sub_order: 5 },
  { main_menu: 'Employee Portal', sub_menu: 'Message', page_key: 'emp_message', route_path: '/employee-portal/message', icon: 'MessageSquare', menu_order: 10, sub_order: 6 },
  { main_menu: 'Employee Portal', sub_menu: 'My Salary Slip', page_key: 'emp_salary_slip', route_path: '/employee-portal/my-salary-slip', icon: 'Receipt', menu_order: 10, sub_order: 7 },

  // Mobile App (menu_order: 11)
  { main_menu: 'Mobile App', sub_menu: 'Attendance Entry', page_key: 'mob_attendance_entry', route_path: '/mobile-app/attendance-entry', icon: 'Fingerprint', menu_order: 11, sub_order: 1 },
  { main_menu: 'Mobile App', sub_menu: 'My Task', page_key: 'mob_my_task', route_path: '/mobile-app/my-task', icon: 'CheckSquare', menu_order: 11, sub_order: 2 },
  { main_menu: 'Mobile App', sub_menu: 'My Attendance', page_key: 'mob_my_attendance', route_path: '/mobile-app/my-attendance', icon: 'Clock', menu_order: 11, sub_order: 3 },
  { main_menu: 'Mobile App', sub_menu: 'My Work Status', page_key: 'mob_my_work_status', route_path: '/mobile-app/my-work-status', icon: 'Activity', menu_order: 11, sub_order: 4 },
  { main_menu: 'Mobile App', sub_menu: 'Notification', page_key: 'mob_notification', route_path: '/mobile-app/notification', icon: 'Bell', menu_order: 11, sub_order: 5 },
  { main_menu: 'Mobile App', sub_menu: 'Company Calendar', page_key: 'mob_calendar', route_path: '/mobile-app/company-calendar', icon: 'Calendar', menu_order: 11, sub_order: 6 },
  { main_menu: 'Mobile App', sub_menu: 'Message', page_key: 'mob_message', route_path: '/mobile-app/message', icon: 'MessageSquare', menu_order: 11, sub_order: 7 },
  { main_menu: 'Mobile App', sub_menu: 'My Salary Slip', page_key: 'mob_salary_slip', route_path: '/mobile-app/my-salary-slip', icon: 'Receipt', menu_order: 11, sub_order: 8 },
  { main_menu: 'Mobile App', sub_menu: 'Customer', page_key: 'mob_customer', route_path: '/mobile-app/customer', icon: 'Building2', menu_order: 11, sub_order: 9 },
  { main_menu: 'Mobile App', sub_menu: 'My Leads', page_key: 'mob_my_leads', route_path: '/mobile-app/my-leads', icon: 'Contact', menu_order: 11, sub_order: 10 },
  { main_menu: 'Mobile App', sub_menu: 'Clients', page_key: 'mob_clients', route_path: '/mobile-app/clients', icon: 'Handshake', menu_order: 11, sub_order: 11 },
  { main_menu: 'Mobile App', sub_menu: 'Invoice', page_key: 'mob_invoice', route_path: '/mobile-app/invoice', icon: 'ReceiptText', menu_order: 11, sub_order: 12 },
  { main_menu: 'Mobile App', sub_menu: 'Payment', page_key: 'mob_payment', route_path: '/mobile-app/payment', icon: 'CreditCard', menu_order: 11, sub_order: 13 },
  { main_menu: 'Mobile App', sub_menu: 'Expense', page_key: 'mob_expense', route_path: '/mobile-app/expense', icon: 'TrendingDown', menu_order: 11, sub_order: 14 },
  { main_menu: 'Mobile App', sub_menu: 'My Trip', page_key: 'mob_my_trip', route_path: '/mobile-app/my-trip', icon: 'MapPin', menu_order: 11, sub_order: 15 },
];

export const DEFAULT_MODULES = [
  { name: 'System settings', description: 'Core settings, roles, users, master data, holidays & events' },
  { name: 'HR & Payroll', description: 'Employee directory, payroll, performance & team management' },
  { name: 'Task', description: 'Task assignment, tracking and reports' },
  { name: 'Telecalling & Follow Up', description: 'Telecalling dashboard, follow ups & call reports' },
  { name: 'Lead Management', description: 'Lead tracking, assignment and transfers' },
  { name: 'CRM', description: 'Customer, services, projects and call tracking' },
  { name: 'Attendance', description: 'Attendance tracking, monthly view and reports' },
  { name: 'Sales', description: 'Clients, quotations, GST invoices and payments' },
  { name: 'Accounts', description: 'Expenses, income and balance sheet' },
  { name: 'Employee Portal', description: 'Self-service portal for employees' },
  { name: 'Mobile App', description: 'Mobile app features and field access' },
];

export const DEFAULT_MASTER_DATA = [
  { name: 'Title', description: 'Salutation / name prefix (Mr, Mrs, Ms, Dr)' },
  { name: 'Gender', description: 'Employee gender options' },
  { name: 'Marital Status', description: 'Single, Married, etc.' },
  { name: 'Blood Group', description: 'Blood group types (A+, O+, etc.)' },
  { name: 'Employee Category', description: 'Staff, Management, Contract, etc.' },
  { name: 'Religion', description: 'Religion dropdown values' },
  { name: 'Designation', description: 'Job titles / designations' },
  { name: 'Department', description: 'Company departments' },
  { name: 'Employment Status', description: 'Joined, Relieved, Suspended, etc.' },
  { name: 'Mode of Employment', description: 'Full Time, Probation, Part-time, Intern' },
];

export const DEFAULT_MASTER_DATA_VALUES = {
  'Title': ['Mr', 'Mrs', 'Ms', 'Dr'],
  'Gender': ['Male', 'Female', 'Other'],
  'Marital Status': ['Single', 'Married', 'Divorced', 'Widowed'],
  'Blood Group': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  'Employee Category': ['Staff', 'Management', 'Executive', 'Contract'],
  'Employment Status': ['Joined', 'Relieved'],
  'Mode of Employment': ['Full Time', 'Probation', 'Part-time', 'Intern'],
  'Designation': ['Director', 'Manager', 'Team Lead', 'Software Engineer', 'HR Executive', 'Accountant'],
  'Department': ['Management', 'HR', 'IT', 'Sales', 'Accounts', 'Operations'],
};
