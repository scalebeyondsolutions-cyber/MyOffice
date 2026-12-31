import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Pencil } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const params = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const data = await apiFetch(`/employees${params}`);
      setEmployees(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, addToast]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">View and manage organization employees</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/employee/add')}>
          <Plus size={16} /> Add New Employee
        </button>
      </div>

      <div className="card card-flush">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search by name, Emp ID, email, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>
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
                <tr>
                  <td colSpan={7} className="empty-state">Loading employees...</td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    No employees found. Click "Add New Employee" to create one.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      {emp.image ? (
                        <img src={emp.image} alt={emp.name} className="emp-avatar" />
                      ) : (
                        <div className="emp-avatar">
                          {(emp.name || 'E').charAt(0).toUpperCase()}
                        </div>
                      )}
                    </td>
                    <td><span className="badge badge-info">{emp.emp_id}</span></td>
                    <td style={{ fontWeight: 600 }}>{emp.name}</td>
                    <td>{emp.designation || '—'}</td>
                    <td>{emp.department || '—'}</td>
                    <td style={{ color: '#64748b' }}>{emp.email}</td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn primary"
                        title="Edit Employee"
                        onClick={() => navigate(`/employee/edit/${emp.id}`)}
                      >
                        <Pencil size={16} />
                      </button>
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
