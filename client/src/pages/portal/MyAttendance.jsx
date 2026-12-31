import React, { useEffect, useState, useCallback } from 'react';
import { LogIn, LogOut, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function MyAttendance() {
  const { addToast } = useToast();
  const [month, setMonth] = useState(currentMonthStr());
  const [today, setToday] = useState(null);
  const [summary, setSummary] = useState({
    present: 0,
    halfDay: 0,
    late: 0,
    early: 0,
    absent: 0,
    od: 0,
    totalHours: 0,
  });
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(
    async (selectedMonth) => {
      setLoading(true);
      try {
        const res = await apiFetch(`/attendance/my?month=${selectedMonth}`);
        setToday(res.today || null);
        setSummary(
          res.summary || { present: 0, halfDay: 0, late: 0, early: 0, absent: 0, od: 0, totalHours: 0 }
        );
        setDays(res.history || []);
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    load(month);
  }, [month, load]);

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      await apiFetch('/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ source: 'Web Portal' }),
      });
      addToast('Checked in successfully', 'success');
      load(month);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      await apiFetch('/attendance/check-out', { method: 'POST' });
      addToast('Checked out successfully', 'success');
      load(month);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const checkedIn = Boolean(today?.check_in);
  const checkedOut = Boolean(today?.check_out);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Attendance</h1>
          <p className="page-subtitle">Mark your daily check-in/check-out and view your monthly sheet</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            type="month"
            className="input"
            style={{ width: 170 }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      {/* Check-In / Check-Out Bar at top */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Today's Status</div>
            <div style={{ display: 'flex', gap: 24, marginTop: 6, flexWrap: 'wrap' }}>
              <div>
                <span style={{ fontSize: 12, color: '#64748b' }}>Check In: </span>
                <strong>{today?.in_time || '--:--'}</strong>
              </div>
              <div>
                <span style={{ fontSize: 12, color: '#64748b' }}>Check Out: </span>
                <strong>{today?.out_time || '--:--'}</strong>
              </div>
              <div>
                <span style={{ fontSize: 12, color: '#64748b' }}>Hours: </span>
                <strong>{today?.hours != null ? `${today.hours}h` : '--'}</strong>
              </div>
              <div>
                <span style={{ fontSize: 12, color: '#64748b' }}>Remarks: </span>
                <strong>{today?.remarks || 'Not Checked In'}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ background: '#16a34a' }}
              disabled={checkedIn || actionLoading}
              onClick={handleCheckIn}
            >
              <LogIn size={16} /> Check In
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ background: '#dc2626' }}
              disabled={!checkedIn || checkedOut || actionLoading}
              onClick={handleCheckOut}
            >
              <LogOut size={16} /> Check Out
            </button>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="stats-grid" style={{ marginBottom: 16 }}>
        <div className="stat-card">
          <div className="stat-label">Present</div>
          <div className="stat-value" style={{ color: '#16a34a' }}>{summary.present}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Absent</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{summary.absent}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">OD</div>
          <div className="stat-value" style={{ color: '#2563eb' }}>{summary.od}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Late</div>
          <div className="stat-value" style={{ color: '#d97706' }}>{summary.late}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Early</div>
          <div className="stat-value" style={{ color: '#7e22ce' }}>{summary.early}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Hours</div>
          <div className="stat-value" style={{ color: '#4f46e5' }}>{summary.totalHours}h</div>
        </div>
      </div>

      {/* Full Month Days Table */}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Status</th>
                <th>In Time</th>
                <th>Out Time</th>
                <th>Hours</th>
                <th>Mode</th>
                <th>Remarks</th>
                <th>Approved</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="empty-state">Loading attendance...</td>
                </tr>
              ) : days.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">No records for selected month</td>
                </tr>
              ) : (
                days.map((d) => {
                  const badgeClass =
                    d.status === 'Present'
                      ? 'badge-success'
                      : d.status === 'Absent'
                      ? 'badge-danger'
                      : d.status === 'OD' || d.status === 'Half Day'
                      ? 'badge-info'
                      : 'badge-muted';
                  return (
                    <tr key={d.attendance_date}>
                      <td style={{ fontWeight: 600 }}>{d.attendance_date}</td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{d.status}</span>
                      </td>
                      <td>{d.in_time || '--:--'}</td>
                      <td>{d.out_time || '--:--'}</td>
                      <td>{d.hours != null ? `${d.hours}h` : '--'}</td>
                      <td>{d.mode || '-'}</td>
                      <td style={{ fontSize: 12.5 }}>{d.remarks || '-'}</td>
                      <td>
                        {d.is_approved === 1 ? (
                          <span style={{ color: '#16a34a', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600 }}>
                            <CheckCircle2 size={14} /> Approved
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 12 }}>Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
