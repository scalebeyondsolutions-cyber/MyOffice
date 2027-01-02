import React, { useEffect, useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { apiRequest } from '../../api/client.js';

export default function MyAttendancePage() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [rows, setRows] = useState([]);
  const [todayRec, setTodayRec] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async (m = month) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/company/my-attendance?month=${m}`);
      setRows(res.data || []);
      setTodayRec(res.today || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(month);
  }, [month]);

  const handleCheckIn = async () => {
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest('/company/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ mode: 'Mobile App' }),
      });
      setSuccess(res.message);
      loadData(month);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheckOut = async () => {
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest('/company/attendance/check-out', {
        method: 'POST',
        body: JSON.stringify({ mode: 'Mobile App' }),
      });
      setSuccess(res.message);
      loadData(month);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Attendance</h1>
          <p className="page-subtitle">
            {todayRec
              ? `Today: In ${todayRec.in_time || '—'} | Out ${todayRec.out_time || '—'} (${todayRec.remark})`
              : 'Not checked in yet today'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={handleCheckIn}>
            <LogIn size={15} /> Check In
          </button>
          <button className="btn btn-secondary" onClick={handleCheckOut}>
            <LogOut size={15} /> Check Out
          </button>
          <input
            type="month"
            className="form-control"
            style={{ width: 165 }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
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
                <th>Date</th>
                <th>Status</th>
                <th>In Time</th>
                <th>Out Time</th>
                <th>Mode</th>
                <th>Remarks</th>
                <th>Approval</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="empty-state">Loading attendance...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="7" className="empty-state">No employee record linked to your account.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.date}>
                    <td style={{ fontWeight: 600 }}>{r.date}</td>
                    <td>
                      {r.status === 'Present' ? (
                        <span className="badge badge-success">Present</span>
                      ) : r.status === 'Absent' ? (
                        <span className="badge badge-danger">Absent</span>
                      ) : r.status === 'OD' ? (
                        <span className="badge badge-info">OD</span>
                      ) : '—'}
                    </td>
                    <td>{r.in_time}</td>
                    <td>{r.out_time}</td>
                    <td>{r.mode}</td>
                    <td>{r.remark}</td>
                    <td>
                      {r.status === '—' ? '—' : r.is_approved ? (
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
      </div>
    </div>
  );
}
