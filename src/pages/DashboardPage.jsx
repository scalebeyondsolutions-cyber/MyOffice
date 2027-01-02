import React, { useEffect, useState } from 'react';
import { Building2, CalendarDays, CalendarOff, Layers, LayoutGrid, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../api/client.js';

export default function DashboardPage() {
  const { user, company } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const endpoint = user?.is_superadmin ? '/superadmin/dashboard' : '/company/dashboard';
    apiRequest(endpoint)
      .then((res) => setStats(res))
      .catch(() => setStats(null));
  }, [user]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Welcome back, {user?.full_name || user?.username}
          </h1>
          <p className="page-subtitle">
            {user?.is_superadmin
              ? 'Superadmin Platform Overview — Manage Organizations, Companies & Modules'
              : `Role: ${user?.role_name}${company?.license_valid_to ? ` • License valid until ${company.license_valid_to}` : ''}`}
          </p>
        </div>
      </div>

      {user?.is_superadmin ? (
        <div className="stats-grid">
          <div className="stat-card">
            <div>
              <div className="stat-label">Organizations</div>
              <div className="stat-value">{stats?.organizations ?? '—'}</div>
            </div>
            <div className="stat-icon"><Building2 size={20} /></div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Companies</div>
              <div className="stat-value">{stats?.companies ?? '—'}</div>
            </div>
            <div className="stat-icon"><LayoutGrid size={20} /></div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Modules</div>
              <div className="stat-value">{stats?.modules ?? '—'}</div>
            </div>
            <div className="stat-icon"><Layers size={20} /></div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Registered Pages</div>
              <div className="stat-value">{stats?.pages ?? '—'}</div>
            </div>
            <div className="stat-icon"><ShieldCheck size={20} /></div>
          </div>
        </div>
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <div>
              <div className="stat-label">Employees</div>
              <div className="stat-value">{stats?.employees ?? '—'}</div>
            </div>
            <div className="stat-icon"><Users size={20} /></div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Users</div>
              <div className="stat-value">{stats?.users ?? '—'}</div>
            </div>
            <div className="stat-icon"><ShieldCheck size={20} /></div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Roles</div>
              <div className="stat-value">{stats?.roles ?? '—'}</div>
            </div>
            <div className="stat-icon"><LayoutGrid size={20} /></div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Holidays</div>
              <div className="stat-value">{stats?.holidays ?? '—'}</div>
            </div>
            <div className="stat-icon"><CalendarOff size={20} /></div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Events</div>
              <div className="stat-value">{stats?.events ?? '—'}</div>
            </div>
            <div className="stat-icon"><CalendarDays size={20} /></div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Quick Guide</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
            {user?.is_superadmin
              ? 'Use the sidebar toggle button on the top-left to expand navigation. Create Organizations, configure Modules and their Pages, then add Companies to automatically generate admin.{company_code} logins with Administrator role permissions.'
              : 'Use the sidebar toggle on the top-left to expand your role-based menus. Click any main menu to reveal its sub-menus. All records displayed here are strictly isolated to your company.'}
          </p>
        </div>
      </div>
    </div>
  );
}
