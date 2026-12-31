import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Roles from './pages/system/Roles';
import MasterData from './pages/system/MasterData';
import Users from './pages/system/Users';
import Holidays from './pages/system/Holidays';
import Events from './pages/system/Events';
import AppSettings from './pages/system/AppSettings';
import Employees from './pages/employee/Employees';
import EmployeeForm from './pages/employee/EmployeeForm';
import CompanyCalendar from './pages/portal/CompanyCalendar';
import ModulePage from './pages/ModulePage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Loading MyOffice...
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />

        {/* System settings */}
        <Route path="system/master-data" element={<MasterData />} />
        <Route path="system/app-settings" element={<AppSettings />} />
        <Route path="system/roles" element={<Roles />} />
        <Route path="system/users" element={<Users />} />
        <Route path="system/holidays" element={<Holidays />} />
        <Route path="system/events" element={<Events />} />

        {/* Employee */}
        <Route path="employee/add" element={<EmployeeForm />} />
        <Route path="employee/edit/:id" element={<EmployeeForm />} />
        <Route path="employee/list" element={<Employees />} />

        {/* Task */}
        <Route path="task/assign" element={<ModulePage moduleName="Task" title="Assign Task" />} />
        <Route path="task/my" element={<ModulePage moduleName="Task" title="My Task" />} />
        <Route path="task/reports" element={<ModulePage moduleName="Task" title="Reports" />} />

        {/* CRM */}
        <Route path="crm/client" element={<ModulePage moduleName="CRM" title="Client" />} />
        <Route path="crm/service" element={<ModulePage moduleName="CRM" title="Service" />} />
        <Route path="crm/project" element={<ModulePage moduleName="CRM" title="Project" />} />
        <Route path="crm/lead" element={<ModulePage moduleName="CRM" title="Lead" />} />

        {/* Attendance */}
        <Route
          path="attendance/employees"
          element={<ModulePage moduleName="Attendance" title="Employee Attendance" />}
        />
        <Route
          path="attendance/monthly"
          element={<ModulePage moduleName="Attendance" title="Monthly View" />}
        />
        <Route
          path="attendance/settings"
          element={<ModulePage moduleName="Attendance" title="Settings" />}
        />

        {/* Sales */}
        <Route path="sales/gst-invoice" element={<ModulePage moduleName="Sales" title="GST Invoice" />} />
        <Route path="sales/invoice" element={<ModulePage moduleName="Sales" title="Invoice" />} />
        <Route path="sales/payment" element={<ModulePage moduleName="Sales" title="Payment" />} />
        <Route path="sales/report" element={<ModulePage moduleName="Sales" title="Report" />} />

        {/* Employee Portal */}
        <Route
          path="portal/my-task"
          element={<ModulePage moduleName="Employee Portal" title="My Task" />}
        />
        <Route
          path="portal/my-attendance"
          element={<ModulePage moduleName="Employee Portal" title="My Attendance" />}
        />
        <Route
          path="portal/my-work-status"
          element={<ModulePage moduleName="Employee Portal" title="My Work Status" />}
        />
        <Route
          path="portal/notification"
          element={<ModulePage moduleName="Employee Portal" title="Notification" />}
        />
        <Route path="portal/company-calendar" element={<CompanyCalendar />} />
        <Route
          path="portal/message"
          element={<ModulePage moduleName="Employee Portal" title="Message" />}
        />
        <Route
          path="portal/my-salary-slip"
          element={<ModulePage moduleName="Employee Portal" title="My Salary Slip" />}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
