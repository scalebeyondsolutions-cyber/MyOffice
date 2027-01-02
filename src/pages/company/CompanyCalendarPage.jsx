import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CompanyCalendarPage() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [data, setData] = useState({ holidays: [], events: [], meetings: [], daysInMonth: 31 });
  const [showMeeting, setShowMeeting] = useState(false);
  const [form, setForm] = useState({ title: '', meeting_date: new Date().toISOString().slice(0, 10), meeting_time: '10:00', description: '' });
  const [error, setError] = useState('');

  const loadCalendar = async (m = month) => {
    try {
      const res = await apiRequest(`/company/calendar?month=${m}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadCalendar(month);
  }, [month]);

  const handleSaveMeeting = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/company/meetings', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowMeeting(false);
      setForm({ title: '', meeting_date: new Date().toISOString().slice(0, 10), meeting_time: '10:00', description: '' });
      loadCalendar(month);
    } catch (err) {
      setError(err.message);
    }
  };

  const [yearNum, monthNum] = month.split('-').map(Number);
  const firstDayWeekday = new Date(yearNum, monthNum - 1, 1).getDay();
  const daysInMonth = data.daysInMonth || new Date(yearNum, monthNum, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const itemsForDay = (d) => {
    const dateStr = `${month}-${String(d).padStart(2, '0')}`;
    const list = [];
    for (const h of data.holidays || []) {
      if (String(h.date).slice(0, 10) === dateStr) list.push({ label: h.title, color: '#dc2626', bg: '#fef2f2', type: 'Holiday' });
    }
    for (const ev of data.events || []) {
      const s = String(ev.start_date).slice(0, 10);
      const e = String(ev.end_date).slice(0, 10);
      if (dateStr >= s && dateStr <= e) list.push({ label: ev.title, color: '#2563eb', bg: '#eff6ff', type: 'Event' });
    }
    for (const mt of data.meetings || []) {
      if (String(mt.date).slice(0, 10) === dateStr) {
        list.push({ label: `${mt.meeting_time ? mt.meeting_time + ' ' : ''}${mt.title}`, color: '#16a34a', bg: '#f0fdf4', type: 'Meeting' });
      }
    }
    return list;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Calendar</h1>
          <p className="page-subtitle">Holidays (red) • Events (blue) • Meetings (green)</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            type="month"
            className="form-control"
            style={{ width: 165 }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <button className="btn btn-primary" onClick={() => setShowMeeting(true)}>
            <Plus size={15} /> Add Meeting
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', borderBottom: '1px solid var(--border)', background: 'var(--surface-muted)' }}>
          {WEEKDAYS.map((w) => (
            <div key={w} style={{ padding: '10px 8px', fontWeight: 600, fontSize: 12, textAlign: 'center', color: 'var(--text-muted)' }}>
              {w}
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
          {cells.map((d, idx) => (
            <div
              key={idx}
              style={{
                minHeight: 96,
                borderRight: (idx + 1) % 7 === 0 ? 'none' : '1px solid #f1f5f9',
                borderBottom: '1px solid #f1f5f9',
                padding: 8,
                background: d ? '#fff' : '#f8fafc',
              }}
            >
              {d && (
                <>
                  <div style={{ fontWeight: 600, fontSize: 12.5, marginBottom: 4 }}>{d}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {itemsForDay(d).map((item, i) => (
                      <div
                        key={i}
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 6px',
                          borderRadius: 5,
                          background: item.bg,
                          color: item.color,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={`${item.type}: ${item.label}`}
                      >
                        {item.label}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {showMeeting && (
        <Modal
          title="Schedule Meeting"
          onClose={() => setShowMeeting(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowMeeting(false)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="meeting-form">Save Meeting</button>
            </>
          }
        >
          <form id="meeting-form" onSubmit={handleSaveMeeting} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Meeting Title *</label>
              <input className="form-control" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input type="date" className="form-control" value={form.meeting_date} onChange={(e) => setForm({ ...form, meeting_date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Time</label>
              <input type="time" className="form-control" value={form.meeting_time} onChange={(e) => setForm({ ...form, meeting_time: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
