import React, { useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function MonthlyView() {
  const { addToast } = useToast();
  const [month, setMonth] = useState(currentMonthStr());
  const [daysInMonth, setDaysInMonth] = useState(31);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadMonthly = useCallback(
    async (selectedMonth) => {
      setLoading(true);
      try {
        const res = await apiFetch(`/attendance/monthly?month=${selectedMonth}`);
        setDaysInMonth(res.daysInMonth || 31);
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
    loadMonthly(month);
  }, [month, loadMonthly]);

  const dayNumbers = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly Attendance View</h1>
          <p className="page-subtitle">
            P = Present, Ab = Absent, OD = On Duty
          </p>
        </div>
        <div>
          <input
            type="month"
            className="input"
            style={{ width: 170 }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap" style={{ overflowX: 'auto' }}>
          <table style={{ fontSize: 12 }}>
            <thead>
              <tr>
                <th style={{ whiteSpace: 'nowrap', position: 'sticky', left: 0, background: '#f9fafc', zIndex: 2 }}>
                  Staff ID
                </th>
                <th style={{ whiteSpace: 'nowrap' }}>Staff Name</th>
                <th style={{ whiteSpace: 'nowrap' }}>Department</th>
                {dayNumbers.map((d) => (
                  <th key={d} style={{ textAlign: 'center', minWidth: 30, padding: '8px 4px' }}>
                    {d}
                  </th>
                ))}
                <th style={{ textAlign: 'center', background: '#dcfce7', color: '#15803d', whiteSpace: 'nowrap' }}>
                  Present
                </th>
                <th style={{ textAlign: 'center', background: '#fee2e2', color: '#b91c1c', whiteSpace: 'nowrap' }}>
                  Absent
                </th>
                <th style={{ textAlign: 'center', background: '#dbeafe', color: '#1d4ed8', whiteSpace: 'nowrap' }}>
                  OD
                </th>
                <th style={{ textAlign: 'center', background: '#fef3c7', color: '#b45309', whiteSpace: 'nowrap' }}>
                  Late
                </th>
                <th style={{ textAlign: 'center', background: '#f3e8ff', color: '#7e22ce', whiteSpace: 'nowrap' }}>
                  Early
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={dayNumbers.length + 8} className="empty-state">
                    Loading monthly attendance...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={dayNumbers.length + 8} className="empty-state">
                    No staff records found
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.employee_id}>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap', position: 'sticky', left: 0, background: '#fff' }}>
                      {row.emp_id}
                    </td>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{row.name}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{row.department}</td>
                    {dayNumbers.map((d) => {
                      const val = row.days[d] || '';
                      const color =
                        val === 'P'
                          ? '#16a34a'
                          : val === 'Ab'
                          ? '#dc2626'
                          : val === 'OD'
                          ? '#2563eb'
                          : '#94a3b8';
                      return (
                        <td
                          key={d}
                          style={{
                            textAlign: 'center',
                            fontWeight: 700,
                            color,
                            padding: '6px 3px',
                          }}
                        >
                          {val || '-'}
                        </td>
                      );
                    })}
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#15803d' }}>
                      {row.present_days}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#b91c1c' }}>
                      {row.absent_days}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#1d4ed8' }}>
                      {row.od_days}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#b45309' }}>
                      {row.late_days}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#7e22ce' }}>
                      {row.early_days}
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
