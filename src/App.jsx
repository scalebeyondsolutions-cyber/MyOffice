import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

// Superadmin Pages
import ModulesPage from './pages/superadmin/ModulesPage.jsx';
import OrganizationsPage from './pages/superadmin/OrganizationsPage.jsx';
import OrganizationFormPage from './pages/superadmin/OrganizationFormPage.jsx';
import CompaniesPage from './pages/superadmin/CompaniesPage.jsx';
import CompanyFormPage from './pages/superadmin/CompanyFormPage.jsx';

// Company Admin Pages
import RolesPage from './pages/company/RolesPage.jsx';
import MasterDataPage from './pages/company/MasterDataPage.jsx';
import UsersPage from './pages/company/UsersPage.jsx';
import HolidaysPage from './pages/company/HolidaysPage.jsx';
import EventsPage from './pages/company/EventsPage.jsx';
import AppSettingsPage from './pages/company/AppSettingsPage.jsx';
import EmployeesPage from './pages/company/EmployeesPage.jsx';
import EmployeeFormPage from './pages/company/EmployeeFormPage.jsx';
import EmployeeAttendancePage from './pages/company/EmployeeAttendancePage.jsx';
import MonthlyAttendancePage from './pages/company/MonthlyAttendancePage.jsx';
import MyAttendancePage from './pages/company/MyAttendancePage.jsx';
import AllTasksPage from './pages/company/AllTasksPage.jsx';
import AllWorkStatusPage from './pages/company/AllWorkStatusPage.jsx';
import MyTasksPage from './pages/company/MyTasksPage.jsx';
import MyWorkStatusPage from './pages/company/MyWorkStatusPage.jsx';
import NotificationsPage from './pages/company/NotificationsPage.jsx';
import CompanyCalendarPage from './pages/company/CompanyCalendarPage.jsx';
import AccountSettingsPage from './pages/AccountSettingsPage.jsx';
import FinancialYearPage from './pages/company/FinancialYearPage.jsx';
import CustomersPage from './pages/company/CustomersPage.jsx';
import ProjectsPage from './pages/company/ProjectsPage.jsx';
import AssignTaskPage from './pages/company/AssignTaskPage.jsx';
import LeadsPage from './pages/company/LeadsPage.jsx';
import FollowUpsPage from './pages/company/FollowUpsPage.jsx';
import ClientsPage from './pages/company/ClientsPage.jsx';
import ClientFormPage from './pages/company/ClientFormPage.jsx';
import ServicesPage from './pages/company/ServicesPage.jsx';
import InvoicesPage from './pages/company/InvoicesPage.jsx';
import QuotationsPage from './pages/company/QuotationsPage.jsx';
import PaymentsPage from './pages/company/PaymentsPage.jsx';
import ExpensesPage from './pages/company/ExpensesPage.jsx';
import TeamManagementPage from './pages/company/TeamManagementPage.jsx';
import TargetManagementPage from './pages/company/TargetManagementPage.jsx';
import MessagesPage from './pages/company/MessagesPage.jsx';

function ProtectedShell({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="empty-state" style={{ paddingTop: 120 }}>Loading MyOffice...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

function SuperadminOnly({ children }) {
  const { user } = useAuth();
  if (!user?.is_superadmin) return <Navigate to="/dashboard" replace />;
  return children;
}

function CompanyRoutes() {
  const { pages } = useAuth();
  const implementedRoutes = new Set([
    '/system-settings/master-data',
    '/system-settings/app-settings',
    '/system-settings/roles',
    '/system-settings/users',
    '/system-settings/holidays',
    '/system-settings/events',
    '/hr-payroll/employees',
    '/attendance/employee-attendance',
    '/attendance/monthly-view',
    '/task/my-task',
    '/task/work-status',
    '/employee-portal/my-attendance',
    '/employee-portal/my-task',
    '/employee-portal/my-work-status',
    '/employee-portal/notification',
    '/employee-portal/company-calendar',
    '/system-settings/financial-year',
    '/crm/customer',
    '/crm/project',
    '/task/assign-task',
    '/crm/lead',
    '/telecalling/todays-follow-up',
    '/sales/client',
    '/crm/services-products',
    '/sales/gst-invoice',
    '/sales/invoice',
    '/sales/quotation',
    '/sales/payment',
    '/accounts/expense',
    '/hr-payroll/team-management',
    '/hr-payroll/target-management',
    '/employee-portal/message',
  ]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedShell>
            <DashboardPage />
          </ProtectedShell>
        }
      />

      {/* Superadmin Routes */}
      <Route
        path="/superadmin/modules"
        element={<ProtectedShell><SuperadminOnly><ModulesPage /></SuperadminOnly></ProtectedShell>}
      />
      <Route
        path="/superadmin/organizations"
        element={<ProtectedShell><SuperadminOnly><OrganizationsPage /></SuperadminOnly></ProtectedShell>}
      />
      <Route
        path="/superadmin/organizations/new"
        element={<ProtectedShell><SuperadminOnly><OrganizationFormPage /></SuperadminOnly></ProtectedShell>}
      />
      <Route
        path="/superadmin/organizations/:id/edit"
        element={<ProtectedShell><SuperadminOnly><OrganizationFormPage /></SuperadminOnly></ProtectedShell>}
      />
      <Route
        path="/superadmin/companies"
        element={<ProtectedShell><SuperadminOnly><CompaniesPage /></SuperadminOnly></ProtectedShell>}
      />
      <Route
        path="/superadmin/companies/new"
        element={<ProtectedShell><SuperadminOnly><CompanyFormPage /></SuperadminOnly></ProtectedShell>}
      />
      <Route
        path="/superadmin/companies/:id/edit"
        element={<ProtectedShell><SuperadminOnly><CompanyFormPage /></SuperadminOnly></ProtectedShell>}
      />

      {/* Company Admin Implemented Routes */}
      <Route path="/system-settings/roles" element={<ProtectedShell><RolesPage /></ProtectedShell>} />
      <Route path="/system-settings/master-data" element={<ProtectedShell><MasterDataPage /></ProtectedShell>} />
      <Route path="/system-settings/users" element={<ProtectedShell><UsersPage /></ProtectedShell>} />
      <Route path="/system-settings/holidays" element={<ProtectedShell><HolidaysPage /></ProtectedShell>} />
      <Route path="/system-settings/events" element={<ProtectedShell><EventsPage /></ProtectedShell>} />
      <Route path="/system-settings/app-settings" element={<ProtectedShell><AppSettingsPage /></ProtectedShell>} />
      <Route path="/hr-payroll/employees" element={<ProtectedShell><EmployeesPage /></ProtectedShell>} />
      <Route path="/hr-payroll/employees/new" element={<ProtectedShell><EmployeeFormPage /></ProtectedShell>} />
      <Route path="/hr-payroll/employees/:id/edit" element={<ProtectedShell><EmployeeFormPage /></ProtectedShell>} />

      {/* Attendance, Tasks, Work Status & Employee Portal */}
      <Route path="/attendance/employee-attendance" element={<ProtectedShell><EmployeeAttendancePage /></ProtectedShell>} />
      <Route path="/attendance/monthly-view" element={<ProtectedShell><MonthlyAttendancePage /></ProtectedShell>} />
      <Route path="/task/my-task" element={<ProtectedShell><AllTasksPage /></ProtectedShell>} />
      <Route path="/task/work-status" element={<ProtectedShell><AllWorkStatusPage /></ProtectedShell>} />
      <Route path="/employee-portal/my-attendance" element={<ProtectedShell><MyAttendancePage /></ProtectedShell>} />
      <Route path="/employee-portal/my-task" element={<ProtectedShell><MyTasksPage /></ProtectedShell>} />
      <Route path="/employee-portal/my-work-status" element={<ProtectedShell><MyWorkStatusPage /></ProtectedShell>} />
      <Route path="/employee-portal/notification" element={<ProtectedShell><NotificationsPage /></ProtectedShell>} />
      <Route path="/employee-portal/company-calendar" element={<ProtectedShell><CompanyCalendarPage /></ProtectedShell>} />
      <Route path="/account/settings" element={<ProtectedShell><AccountSettingsPage /></ProtectedShell>} />
      <Route path="/system-settings/financial-year" element={<ProtectedShell><FinancialYearPage /></ProtectedShell>} />
      <Route path="/crm/customer" element={<ProtectedShell><CustomersPage /></ProtectedShell>} />
      <Route path="/crm/project" element={<ProtectedShell><ProjectsPage /></ProtectedShell>} />
      <Route path="/task/assign-task" element={<ProtectedShell><AssignTaskPage /></ProtectedShell>} />
      <Route path="/crm/lead" element={<ProtectedShell><LeadsPage /></ProtectedShell>} />
      <Route path="/telecalling/todays-follow-up" element={<ProtectedShell><FollowUpsPage /></ProtectedShell>} />
      <Route path="/sales/client" element={<ProtectedShell><ClientsPage /></ProtectedShell>} />
      <Route path="/sales/client/new" element={<ProtectedShell><ClientFormPage /></ProtectedShell>} />
      <Route path="/sales/client/:id/edit" element={<ProtectedShell><ClientFormPage /></ProtectedShell>} />
      <Route path="/crm/services-products" element={<ProtectedShell><ServicesPage /></ProtectedShell>} />
      <Route path="/sales/gst-invoice" element={<ProtectedShell><InvoicesPage /></ProtectedShell>} />
      <Route path="/sales/invoice" element={<ProtectedShell><InvoicesPage /></ProtectedShell>} />
      <Route path="/sales/quotation" element={<ProtectedShell><QuotationsPage /></ProtectedShell>} />
      <Route path="/sales/payment" element={<ProtectedShell><PaymentsPage /></ProtectedShell>} />
      <Route path="/accounts/expense" element={<ProtectedShell><ExpensesPage /></ProtectedShell>} />
      <Route path="/hr-payroll/team-management" element={<ProtectedShell><TeamManagementPage /></ProtectedShell>} />
      <Route path="/hr-payroll/target-management" element={<ProtectedShell><TargetManagementPage /></ProtectedShell>} />
      <Route path="/employee-portal/message" element={<ProtectedShell><MessagesPage /></ProtectedShell>} />

      {/* Dynamic RBAC Placeholder Routes for all other assigned web pages */}
      {pages
        .filter((p) => p.main_menu !== 'Mobile App' && !implementedRoutes.has(p.route_path))
        .map((p) => (
          <Route
            key={p.page_key}
            path={p.route_path}
            element={
              <ProtectedShell>
                <PlaceholderPage mainMenu={p.main_menu} subMenu={p.sub_menu} />
              </ProtectedShell>
            }
          />
        ))}

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CompanyRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
