import React, { useEffect, useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { apiFetch } from '../../api';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export default function CompanyCalendar() {
  const [month, setMonth] = useState(currentMonthStr());
  const [holidays, setHolidays] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch('/holidays?page=1&limit=200'),
      apiFetch('/events?page=1&limit=200'),
    ])
      .then(([hRes, eRes]) => {
        setHolidays((hRes.data || []).filter((h) => h.is_active));
        setEvents((eRes.data || []).filter((e) => e.is_active));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const [year, mon] = month.split('-').map(Number);

  const shiftMonth = (delta) => {
    const d = new Date(year, mon - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  };

  const monthItems = useMemo(() => {
    const map = {};
    const addItem = (dateStr, item) => {
      if (!dateStr.startsWith(month)) return;
      if (!map[dateStr]) map[dateStr] = [];
      map[dateStr].push(item);
    };

    for (const h of holidays) {
      addItem(h.holiday_date, { type: 'Holiday', name: h.name, color: '#dc2626', bg: '#fee2e2' });
    }
    for (const e of events) {
      const eType = e.event_type === 'Meeting' ? 'Meeting' : 'Event';
      const color = eType === 'Meeting' ? '#2563eb' : '#16a34a';
      const bg = eType === 'Meeting' ? '#dbeafe' : '#dcfce7';
      const start = new Date(`${e.from_date}T00:00:00`);
      const end = new Date(`${e.to_date}T00:00:00`);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const ds = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        addItem(ds, { type: eType, name: e.name, color, bg });
      }
    }
    return map;
  }, [holidays, events, month]);

  const firstDayOfWeek = new Date(year, mon - 1, 1).getDay();
  const daysInMonth = new Date(year, mon, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const monthLabel = new Date(year, mon - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const filteredHolidays = holidays.filter((h) => h.holiday_date.startsWith(month));
  const filteredEvents = events.filter(
    (e) =>
      e.from_date.startsWith(month) ||
      e.to_date.startsWith(month) ||
      (e.from_date < `${month}-01` && e.to_date > `${month}-${pad2(daysInMonth)}`)
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Calendar</h1>
          <p className="page-subtitle">Monthly view of Holidays, Events, and Meetings</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => shiftMonth(-1)}>
            <ChevronLeft size={16} />
          </button>
          <input
            type="month"
            className="input"
            style={{ width: 165 }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => shiftMonth(1)}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 14, flexWrap: 'wrap', fontSize: 12.5 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: '#dc2626' }} /> Holiday
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: '#16a34a' }} /> Event
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: '#2563eb' }} /> Meeting
        </span>
      </div>

      {loading ? (
        <div className="empty-state">Loading calendar...</div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>{monthLabel}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {WEEKDAYS.map((w) => (
                <div
                  key={w}
                  style={{
                    textAlign: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#64748b',
                    padding: '6px 0',
                  }}
                >
                  {w}
                </div>
              ))}
              {cells.map((day, idx) => {
                if (!day) {
                  return <div key={`empty-${idx}`} style={{ minHeight: 82, background: '#f8fafc', borderRadius: 6 }} />;
                }
                const ds = `${year}-${pad2(mon)}-${pad2(day)}`;
                const items = monthItems[ds] || [];
                return (
                  <div
                    key={ds}
                    style={{
                      minHeight: 82,
                      border: '1px solid #e5e9f2',
                      borderRadius: 8,
                      padding: 6,
                      background: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>{day}</div>
                    {items.map((it, i) => (
                      <div
                        key={i}
                        style={{
                          fontSize: 10.5,
                          fontWeight: 600,
                          color: it.color,
                          background: it.bg,
                          padding: '2px 5px',
                          borderRadius: 4,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={`${it.type}: ${it.name}`}
                      >
                        {it.name}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
                Holidays ({filteredHolidays.length})
              </h3>
              {filteredHolidays.length === 0 ? (
                <div className="empty-state" style={{ padding: '16px 0' }}>No holidays this month</div>
              ) : (
                filteredHolidays.map((h) => (
                  <div key={h.id} className="list-item">
                    <div>
                      <div style={{ fontWeight: 600 }}>{h.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{h.code}</div>
                    </div>
                    <span className="badge badge-danger">{h.holiday_date}</span>
                  </div>
                ))
              )}
            </div>

            <div className="card">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
                Events & Meetings ({filteredEvents.length})
              </h3>
              {filteredEvents.length === 0 ? (
                <div className="empty-state" style={{ padding: '16px 0' }}>
                  No events or meetings this month
                </div>
              ) : (
                filteredEvents.map((e) => (
                  <div key={e.id} className="list-item">
                    <div>
                      <div style={{ fontWeight: 600 }}>{e.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        {e.event_type || 'Event'} · {e.code}
                      </div>
                    </div>
                    <span
                      className={`badge ${
                        e.event_type === 'Meeting' ? 'badge-info' : 'badge-success'
                      }`}
                    >
                      {e.from_date === e.to_date ? e.from_date : `${e.from_date} → ${e.to_date}`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
