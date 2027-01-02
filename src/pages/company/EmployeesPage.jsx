import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Pagination from '../../components/Pagination.jsx';

export default function EmployeesPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (p = page, s = search) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', search: s });
      const res = await apiRequest(`/company/employees?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page, search);
  }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadData(1, search);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">Manage employee profiles, roles, and education records</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/hr-payroll/employees/new')}>
          <Plus size={16} /> Add New Employee
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={handleSearch} className="toolbar-left">
            <input
              type="text"
              className="form-control"
              style={{ width: 260 }}
              placeholder="Search by Name, EmpID, or Email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              <Search size={14} /> Search
            </button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee Photo</th>
                <th>EmpID</th>
                <th>Employee Name</th>
                <th>Designation</th>
                <th>Department</th>
                <th>Email Id</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="empty-state">Loading employees...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="7" className="empty-state">No employees found.</td></tr>
              ) : (
                rows.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      {emp.image ? (
                        <img src={emp.image} alt={emp.name} className="avatar-circle" />
                      ) : (
                        <div className="avatar-circle">{(emp.name || 'E')[0].toUpperCase()}</div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600 }}>{emp.emp_id}</td>
                    <td>{emp.name}</td>
                    <td>{emp.designation || '—'}</td>
                    <td>{emp.department || '—'}</td>
                    <td>{emp.email}</td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/hr-payroll/employees/${emp.id}/edit`)}
                      >
                        <Pencil size={13} /> Edit
                      </button>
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
