import React, { useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  Shield,
  Database,
  CalendarOff,
  CalendarDays,
} from 'lucide-react';
import { apiFetch } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({
    stats: {
      totalEmployees: 0,
      activeUsers: 0,
      totalRoles: 0,
      totalMasterData: 0,
      upcomingHolidaysCount: 0,
      upcomingEventsCount: 0,
    },
    upcomingHolidays: [],
    upcomingEvents: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/dashboard')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Total Employees', value: data.stats.totalEmployees, icon: UserCheck },
    { label: 'Active Users', value: data.stats.activeUsers, icon: Users },
    { label: 'Active Roles', value: data.stats.totalRoles, icon: Shield },
    { label: 'Master Data', value: data.stats.totalMasterData, icon: Database },
    { label: 'Upcoming Holidays', value: data.stats.upcomingHolidaysCount, icon: CalendarOff },
    { label: 'Upcoming Events', value: data.stats.upcomingEventsCount, icon: CalendarDays },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name || 'User'}</h1>
          <p className="page-subtitle">
            Role: <strong>{user?.role_name}</strong> · Here is your organization overview
          </p>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="stat-card">
              <div className="stat-icon">
                <Icon size={22} />
              </div>
              <div>
                <div className="stat-value">{loading ? '—' : c.value}</div>
                <div className="stat-label">{c.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Upcoming Holidays</h3>
          {data.upcomingHolidays.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 0' }}>
              No upcoming holidays
            </div>
          ) : (
            data.upcomingHolidays.map((h) => (
              <div key={h.id} className="list-item">
                <div>
                  <div style={{ fontWeight: 600 }}>{h.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{h.code}</div>
                </div>
                <span className="badge badge-info">{h.holiday_date}</span>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Upcoming Events</h3>
          {data.upcomingEvents.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 0' }}>
              No upcoming events
            </div>
          ) : (
            data.upcomingEvents.map((e) => (
              <div key={e.id} className="list-item">
                <div>
                  <div style={{ fontWeight: 600 }}>{e.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{e.code}</div>
                </div>
                <span className="badge badge-success">
                  {e.from_date === e.to_date ? e.from_date : `${e.from_date} → ${e.to_date}`}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
