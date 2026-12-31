import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../api';

export default function CompanyCalendar() {
  const [holidays, setHolidays] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch('/holidays?page=1&limit=100'),
      apiFetch('/events?page=1&limit=100'),
    ])
      .then(([hRes, eRes]) => {
        setHolidays((hRes.data || []).filter((h) => h.is_active));
        setEvents((eRes.data || []).filter((e) => e.is_active));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Calendar</h1>
          <p className="page-subtitle">Active holidays and scheduled organization events</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading calendar...</div>
      ) : (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Holidays</h3>
            {holidays.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px 0' }}>No holidays scheduled</div>
            ) : (
              holidays.map((h) => (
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
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Events</h3>
            {events.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px 0' }}>No events scheduled</div>
            ) : (
              events.map((e) => (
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
      )}
    </div>
  );
}
