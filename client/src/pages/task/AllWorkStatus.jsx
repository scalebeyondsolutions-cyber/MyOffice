import React, { useEffect, useState, useCallback } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';
import Pagination from '../../components/Pagination';

export default function AllWorkStatus() {
  const { addToast } = useToast();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ date: '', employee: '' });

  const load = useCallback(
    async (page = 1, activeFilters = filters) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: '25' });
        if (activeFilters.date) params.set('date', activeFilters.date);
        if (activeFilters.employee.trim()) params.set('employee', activeFilters.employee.trim());

        const res = await apiFetch(`/work-status/all?${params.toString()}`);
        setRows(res.data || []);
        setPagination(res.pagination || { page: 1, limit: 25, total: 0, totalPages: 1 });
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [addToast, filters]
  );

  useEffect(() => {
    load(1, filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    load(1, filters);
  };

  const handleReset = () => {
    const empty = { date: '', employee: '' };
    setFilters(empty);
    load(1, empty);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Work Status</h1>
          <p className="page-subtitle">Daily work status updates from all employees</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <form
          onSubmit={handleFilterSubmit}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}
        >
          <div className="form-group" style={{ minWidth: 160 }}>
            <label className="form-label">Date</label>
            <input
              type="date"
              className="input"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ minWidth: 220, flex: 1 }}>
            <label className="form-label">Employee Name / ID</label>
            <input
              className="input"
              placeholder="Search employee..."
              value={filters.employee}
              onChange={(e) => setFilters({ ...filters, employee: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary btn-sm">
              <Filter size={14} /> Filter
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Project</th>
                <th>Work Done</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-state">Loading work status...</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">No work status records found</td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{r.work_date}</td>
                    <td style={{ fontWeight: 600 }}>
                      {r.employee_name} {r.emp_id ? `(${r.emp_id})` : ''}
                    </td>
                    <td>{r.department || '-'}</td>
                    <td style={{ fontWeight: 600 }}>{r.project}</td>
                    <td>{r.work_done}</td>
                    <td style={{ maxWidth: 260, fontSize: 12.5, color: '#475569' }}>
                      {r.description || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={(p) => load(p, filters)} />
      </div>
    </div>
  );
}
