import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { apiRequest } from '../../api/client.js';

function calcRemark(status, inTime, outTime) {
  if (status === 'Absent') return 'Absent';
  if (status === 'OD') return 'On Duty';
  const parse = (t) => {
    const [h, m] = (t || '').split(':').map(Number);
    return Number.isNaN(h) || Number.isNaN(m) ? null : h * 60 + m;
  };
  const i = parse(inTime || '09:00');
  const o = parse(outTime || '16:00');
  const late = i !== null && i > 9 * 60 + 15;
  const early = o !== null && o < 15 * 60 + 45;
  const dur = i !== null && o !== null && o > i ? o - i : 420;
  const parts = [dur < 270 ? 'Half Day' : 'Full Day'];
  if (late) parts.push('Late Attendance');
  if (early) parts.push('Early Attendance');
  return parts.join(', ');
}

export default function EmployeeAttendancePage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [approveChecked, setApproveChecked] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async (selectedDate = date) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest(`/company/attendance?date=${selectedDate}`);
      setRows(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(date);
  }, [date]);

  const updateRow = (idx, patch) => {
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const next = { ...r, ...patch };
        next.remark = calcRemark(next.status, next.in_time, next.out_time);
        return next;
      })
    );
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest('/company/attendance/submit', {
        method: 'POST',
        body: JSON.stringify({
          date,
          approve: approveChecked,
          entries: rows.map((r) => ({
            employee_id: r.employee_id,
            status: r.status,
            in_time: r.in_time,
            out_time: r.out_time,
            mode: r.mode,
          })),
        }),
      });
      setSuccess(res.message);
      loadData(date);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employee Attendance</h1>
          <p className="page-subtitle">Default shift: 09:00 to 16:00 (04:00 PM) • Mark Present, Absent, or OD</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label className="form-label" style={{ margin: 0 }}>Date:</label>
          <input
            type="date"
            className="form-control"
            style={{ width: 170 }}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Emp ID</th>
                <th>Staff Name</th>
                <th>Status</th>
                <th>In Time</th>
                <th>Out Time</th>
                <th>Mode</th>
                <th>Remarks</th>
                <th>Approved</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="empty-state">Loading attendance...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="8" className="empty-state">No employees found. Add employees first.</td></tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={r.employee_id}>
                    <td style={{ fontWeight: 600 }}>{r.emp_id}</td>
                    <td>{r.name}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {['Present', 'Absent', 'OD'].map((st) => {
                          const active = r.status === st;
                          const bg = !active
                            ? 'var(--surface-muted)'
                            : st === 'Present'
                            ? '#16a34a'
                            : st === 'Absent'
                            ? '#dc2626'
                            : '#2563eb';
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateRow(idx, { status: st })}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 6,
                                border: '1px solid var(--border)',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                                background: bg,
                                color: active ? '#fff' : 'var(--text)',
                              }}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td>
                      <input
                        type="time"
                        className="form-control"
                        style={{ width: 118 }}
                        value={r.in_time || '09:00'}
                        onChange={(e) => updateRow(idx, { in_time: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="time"
                        className="form-control"
                        style={{ width: 118 }}
                        value={r.out_time || '16:00'}
                        onChange={(e) => updateRow(idx, { out_time: e.target.value })}
                      />
                    </td>
                    <td>
                      <span className={`badge ${r.mode === 'Mobile App' ? 'badge-info' : 'badge-success'}`}>
                        {r.mode}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>{r.remark}</td>
                    <td>
                      {r.is_approved ? (
                        <span className="badge badge-success">Approved</span>
                      ) : (
                        <span className="badge badge-danger">Pending</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            padding: '14px 18px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={approveChecked}
              onChange={(e) => setApproveChecked(e.target.checked)}
            />
            <span style={{ fontWeight: 600 }}>Approve Attendance (notifies employees)</span>
          </label>
          <button className="btn btn-primary" disabled={saving || rows.length === 0} onClick={handleSubmit}>
            {approveChecked ? <CheckCircle2 size={15} /> : <Save size={15} />}
            {saving ? 'Saving...' : 'Submit Attendance'}
          </button>
        </div>
      </div>
    </div>
  );
}
