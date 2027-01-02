import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Pagination from '../../components/Pagination.jsx';

export default function AllWorkStatusPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ date: '', employee_name: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25' });
      if (f.date) qs.set('date', f.date);
      if (f.employee_name) qs.set('employee_name', f.employee_name);
      const res = await apiRequest(`/company/work-status?${qs}`);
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

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Work Status</h1>
          <p className="page-subtitle">All employee work status entries with filters and pagination</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={handleFilter} className="toolbar-left">
            <input
              type="date"
              className="form-control"
              style={{ width: 160 }}
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
            <input
              type="text"
              className="form-control"
              style={{ width: 220 }}
              placeholder="Employee name..."
              value={filters.employee_name}
              onChange={(e) => setFilters({ ...filters, employee_name: e.target.value })}
            />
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
                <th>Work Done</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="empty-state">Loading work status...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="5" className="empty-state">No work status entries found.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.work_date}</td>
                    <td style={{ fontWeight: 600 }}>{r.employee_name || '—'}</td>
                    <td>{r.project || '—'}</td>
                    <td>{r.work_done}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{r.description || '—'}</td>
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
