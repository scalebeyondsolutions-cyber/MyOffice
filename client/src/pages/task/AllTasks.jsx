import React, { useEffect, useState, useCallback } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';
import Pagination from '../../components/Pagination';

export default function AllTasks() {
  const { addToast } = useToast();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    date: '',
    employee: '',
    due_date: '',
    status: '',
  });

  const load = useCallback(
    async (page = 1, activeFilters = filters) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: '25' });
        if (activeFilters.date) params.set('date', activeFilters.date);
        if (activeFilters.employee.trim()) params.set('employee', activeFilters.employee.trim());
        if (activeFilters.due_date) params.set('due_date', activeFilters.due_date);
        if (activeFilters.status) params.set('status', activeFilters.status);

        const res = await apiFetch(`/tasks/all?${params.toString()}`);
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
    const empty = { date: '', employee: '', due_date: '', status: '' };
    setFilters(empty);
    load(1, empty);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">All employee tasks across the organization</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <form
          onSubmit={handleFilterSubmit}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}
        >
          <div className="form-group" style={{ minWidth: 150 }}>
            <label className="form-label">Task Date</label>
            <input
              type="date"
              className="input"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ minWidth: 190, flex: 1 }}>
            <label className="form-label">Employee Name / ID</label>
            <input
              className="input"
              placeholder="Search employee..."
              value={filters.employee}
              onChange={(e) => setFilters({ ...filters, employee: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ minWidth: 150 }}>
            <label className="form-label">Due Date</label>
            <input
              type="date"
              className="input"
              value={filters.due_date}
              onChange={(e) => setFilters({ ...filters, due_date: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ minWidth: 140 }}>
            <label className="form-label">Status</label>
            <select
              className="select"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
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
                <th>Project</th>
                <th>Task</th>
                <th>Description</th>
                <th>Assigned To</th>
                <th>Assigned By</th>
                <th>Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="empty-state">Loading tasks...</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">No tasks found</td>
                </tr>
              ) : (
                rows.map((t) => (
                  <tr key={t.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{t.task_date}</td>
                    <td style={{ fontWeight: 600 }}>{t.project}</td>
                    <td style={{ fontWeight: 600 }}>{t.task_title}</td>
                    <td style={{ maxWidth: 220, fontSize: 12.5, color: '#475569' }}>
                      {t.description || '-'}
                    </td>
                    <td>{t.assigned_to_name}</td>
                    <td>{t.assigned_by_name}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{t.due_date || '-'}</td>
                    <td>
                      <span
                        className={`badge ${
                          t.status === 'Completed' ? 'badge-success' : 'badge-warning'
                        }`}
                      >
                        {t.status}
                      </span>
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
