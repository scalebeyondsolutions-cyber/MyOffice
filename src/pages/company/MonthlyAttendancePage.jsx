import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client.js';

export default function MonthlyAttendancePage() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [daysInMonth, setDaysInMonth] = useState(31);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest(`/company/attendance/monthly?month=${month}`)
      .then((res) => {
        setDaysInMonth(res.daysInMonth || 31);
        setRows(res.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [month]);

  const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly View</h1>
          <p className="page-subtitle">P = Present • Ab = Absent • OD = On Duty</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label className="form-label" style={{ margin: 0 }}>Month:</label>
          <input
            type="month"
            className="form-control"
            style={{ width: 170 }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table" style={{ fontSize: 12 }}>
            <thead>
              <tr>
                <th>Staff ID</th>
                <th>Staff Name</th>
                <th>Department</th>
                {dayHeaders.map((d) => (
                  <th key={d} style={{ textAlign: 'center', padding: '8px 6px' }}>{d}</th>
                ))}
                <th style={{ textAlign: 'center' }}>Present</th>
                <th style={{ textAlign: 'center' }}>Absent</th>
                <th style={{ textAlign: 'center' }}>OD</th>
                <th style={{ textAlign: 'center' }}>Late</th>
                <th style={{ textAlign: 'center' }}>Early</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={dayHeaders.length + 8} className="empty-state">Loading monthly view...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={dayHeaders.length + 8} className="empty-state">No employees found.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.employee_id}>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.emp_id}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{r.name}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{r.department || '—'}</td>
                    {dayHeaders.map((d) => {
                      const val = r.days?.[d] || '';
                      const color = val === 'P' ? '#16a34a' : val === 'Ab' ? '#dc2626' : val === 'OD' ? '#2563eb' : '#94a3b8';
                      return (
                        <td key={d} style={{ textAlign: 'center', padding: '8px 5px', fontWeight: 700, color }}>
                          {val || '·'}
                        </td>
                      );
                    })}
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#16a34a' }}>{r.totals.present}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#dc2626' }}>{r.totals.absent}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#2563eb' }}>{r.totals.od}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#d97706' }}>{r.totals.late}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#7c3aed' }}>{r.totals.early}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
