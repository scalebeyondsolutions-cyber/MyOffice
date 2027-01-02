import React, { useEffect, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Pagination from '../../components/Pagination.jsx';

export default function AllTasksPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ date: '', employee_name: '', due_date: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25' });
      if (f.date) qs.set('date', f.date);
      if (f.employee_name) qs.set('employee_name', f.employee_name);
      if (f.due_date) qs.set('due_date', f.due_date);
      if (f.status) qs.set('status', f.status);
      const res = await apiRequest(`/company/tasks?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page, filters);
  }, [page]);

  const handleFilter = (e) => {
    e.preventDefault();
    setPage(1);
    loadData(1, filters);
  };

  const markComplete = async (id) => {
    try {
      await apiRequest(`/company/tasks/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Completed' }),
      });
      loadData(page, filters);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Task</h1>
          <p className="page-subtitle">All employee tasks with filters and 25-record pagination</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={handleFilter} className="toolbar-left">
            <input
              type="date"
              className="form-control"
              style={{ width: 150 }}
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
              title="Task Date"
            />
            <input
              type="text"
              className="form-control"
              style={{ width: 190 }}
              placeholder="Employee name..."
              value={filters.employee_name}
              onChange={(e) => setFilters({ ...filters, employee_name: e.target.value })}
            />
            <input
              type="date"
              className="form-control"
              style={{ width: 150 }}
              value={filters.due_date}
              onChange={(e) => setFilters({ ...filters, due_date: e.target.value })}
              title="Due Date"
            />
            <select
              className="form-control"
              style={{ width: 140 }}
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
            <button type="submit" className="btn btn-secondary">
              <Search size={14} /> Filter
            </button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Employee</th>
                <th>Project</th>
                <th>Task</th>
                <th>Assigned By</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="empty-state">Loading tasks...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="8" className="empty-state">No tasks found.</td></tr>
              ) : (
                rows.map((t) => (
                  <tr key={t.id}>
                    <td>{t.task_date || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{t.assigned_to_name || '—'}</td>
                    <td>{t.project || '—'}</td>
                    <td>{t.title}</td>
                    <td>{t.assigned_by_name || '—'}</td>
                    <td>{t.due_date || '—'}</td>
                    <td>
                      <span className={`badge ${t.status === 'Completed' ? 'badge-success' : 'badge-danger'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td>
                      {t.status === 'Pending' && (
                        <button className="btn btn-secondary btn-sm" onClick={() => markComplete(t.id)}>
                          <CheckCircle2 size={13} /> Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}
