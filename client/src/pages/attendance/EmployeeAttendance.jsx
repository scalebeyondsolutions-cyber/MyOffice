import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, RefreshCw, Calendar } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toMinutes(t) {
  if (!t) return null;
  const parts = String(t).split(':');
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function computeRemarks(status, inTime, outTime) {
  if (status === 'Absent') return 'Absent';
  if (status === 'OD') return 'On Duty';
  const inMin = toMinutes(inTime || '09:00');
  const outMin = toMinutes(outTime || '16:00');
  const hours = inMin !== null && outMin !== null && outMin >= inMin ? (outMin - inMin) / 60 : null;
  const parts = [];
  if (hours !== null && hours > 0 && hours < 5) {
    parts.push('Half Day');
  } else {
    parts.push('Full Day');
  }
  if (inMin !== null && inMin > 9 * 60) parts.push('Late Attendance');
  if (outMin !== null && outMin < 16 * 60) parts.push('Early Attendance');
  return parts.join(', ');
}

export default function EmployeeAttendance() {
  const { addToast } = useToast();
  const [date, setDate] = useState(todayStr());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadDaily = useCallback(
    async (selectedDate) => {
      setLoading(true);
      try {
        const res = await apiFetch(`/attendance/daily?date=${selectedDate}`);
        setRows(res.data || []);
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    loadDaily(date);
  }, [date, loadDaily]);

  const updateRow = (idx, patch) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, ...patch };
        if (patch.status === 'Absent') {
          updated.in_time = '';
          updated.out_time = '';
        } else if (
          (patch.status === 'Present' || patch.status === 'OD') &&
          !updated.in_time
        ) {
          updated.in_time = '09:00';
          updated.out_time = '16:00';
        }
        updated.remarks = computeRemarks(updated.status, updated.in_time, updated.out_time);
        return updated;
      })
    );
  };

  const handleApprove = async () => {
    if (rows.length === 0) return;
    setSaving(true);
    try {
      await apiFetch('/attendance/approve', {
        method: 'POST',
        body: JSON.stringify({
          date,
          entries: rows.map((r) => ({
            user_id: r.user_id,
            status: r.status,
            in_time: r.in_time,
            out_time: r.out_time,
            mode: r.mode,
            remarks: r.remarks,
          })),
        }),
      });
      addToast(`Attendance approved and saved for ${date}`, 'success');
      loadDaily(date);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const presentCount = rows.filter((r) => r.status === 'Present').length;
  const absentCount = rows.filter((r) => r.status === 'Absent').length;
  const odCount = rows.filter((r) => r.status === 'OD').length;
  const allApproved = rows.length > 0 && rows.every((r) => r.is_approved === 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employee Attendance</h1>
          <p className="page-subtitle">
            Default shift: 09:00 AM – 04:00 PM. Review mobile check-ins or mark manually and approve.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={16} color="#64748b" />
            <input
              type="date"
              className="input"
              style={{ width: 165 }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => loadDaily(date)}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid" style={{ marginBottom: 16 }}>
        <div className="stat-card">
          <div className="stat-label">Total Staff</div>
          <div className="stat-value">{rows.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Present</div>
          <div className="stat-value" style={{ color: '#16a34a' }}>{presentCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Absent</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{absentCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">On Duty (OD)</div>
          <div className="stat-value" style={{ color: '#2563eb' }}>{odCount}</div>
        </div>
      </div>

      <div className="card">
        {allApproved && (
          <div
            style={{
              background: '#dcfce7',
              color: '#15803d',
              padding: '10px 14px',
              borderRadius: 8,
              marginBottom: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <CheckCircle2 size={16} /> Attendance for {date} has been approved.
          </div>
        )}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Staff ID</th>
                <th>Staff Name</th>
                <th>Department</th>
                <th>Status</th>
                <th>In Time</th>
                <th>Out Time</th>
                <th>Mode</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    Loading staff attendance...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    No active employees found
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={row.employee_id}>
                    <td style={{ fontWeight: 600 }}>{row.emp_id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{row.name}</div>
                      {row.is_approved === 1 && (
                        <span className="badge badge-success" style={{ fontSize: 10, marginTop: 2 }}>
                          Approved
                        </span>
                      )}
                    </td>
                    <td>{row.department}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {['Present', 'Absent', 'OD'].map((st) => {
                          const active = row.status === st;
                          const bg = !active
                            ? '#f1f5f9'
                            : st === 'Present'
                            ? '#16a34a'
                            : st === 'Absent'
                            ? '#dc2626'
                            : '#2563eb';
                          const color = active ? '#ffffff' : '#475569';
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateRow(idx, { status: st })}
                              style={{
                                border: 'none',
                                borderRadius: 6,
                                padding: '5px 10px',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                                background: bg,
                                color,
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
                        className="input"
                        style={{ width: 115, padding: '4px 8px' }}
                        disabled={row.status === 'Absent'}
                        value={row.in_time || ''}
                        onChange={(e) => updateRow(idx, { in_time: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="time"
                        className="input"
                        style={{ width: 115, padding: '4px 8px' }}
                        disabled={row.status === 'Absent'}
                        value={row.out_time || ''}
                        onChange={(e) => updateRow(idx, { out_time: e.target.value })}
                      />
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          row.mode === 'Mobile App' ? 'badge-info' : 'badge-muted'
                        }`}
                      >
                        {row.mode}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5, maxWidth: 200 }}>{row.remarks}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 12,
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid #e5e9f2',
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading || saving || rows.length === 0}
            onClick={handleApprove}
          >
            <CheckCircle2 size={16} />
            {saving ? 'Approving & Saving...' : 'Approve & Submit Attendance'}
          </button>
        </div>
      </div>
    </div>
  );
}
