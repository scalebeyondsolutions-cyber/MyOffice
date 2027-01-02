import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

export default function UsersPage() {
  const [rows, setRows] = useState([]);
  const [roles, setRoles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modal, setModal] = useState(null);

  const loadData = async (p = page, s = search, rf = roleFilter) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', search: s });
      if (rf) qs.set('role_id', rf);
      const res = await apiRequest(`/company/users?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest('/company/roles').then((res) => setRoles(res.data || []));
  }, []);

  useEffect(() => {
    loadData(page, search, roleFilter);
  }, [page, roleFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadData(1, search, roleFilter);
  };

  const saveUser = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/users/${modal.id}`, {
          method: 'PUT',
          body: JSON.stringify(modal),
        });
        setSuccess('User updated successfully.');
      } else {
        await apiRequest('/company/users', {
          method: 'POST',
          body: JSON.stringify(modal),
        });
        setSuccess('User created successfully.');
      }
      setModal(null);
      loadData(page, search, roleFilter);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Manage user accounts and role assignments for your company</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setModal({ username: '', full_name: '', email: '', password: '', role_id: roles[0]?.id || '', is_active: true })}
        >
          <Plus size={16} /> Add New User
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={handleSearch} className="toolbar-left">
            <input
              type="text"
              className="form-control"
              style={{ width: 240 }}
              placeholder="Search by username..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="form-control"
              style={{ width: 190 }}
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <button type="submit" className="btn btn-secondary">
              <Search size={14} /> Search
            </button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Full Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="empty-state">Loading users...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="5" className="empty-state">No users found.</td></tr>
              ) : (
                rows.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.username}</td>
                    <td>{u.full_name || '—'}</td>
                    <td><span className="badge badge-info">{u.role_name || '—'}</span></td>
                    <td>
                      <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setModal({
                            id: u.id,
                            username: u.username,
                            full_name: u.full_name || '',
                            email: u.email || '',
                            password: '',
                            role_id: u.role_id,
                            is_active: Boolean(u.is_active),
                          })
                        }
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

      {modal && (
        <Modal
          title={modal.id ? 'Edit User' : 'Add New User'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="user-form">Save User</button>
            </>
          }
        >
          <form id="user-form" onSubmit={saveUser} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Username *</label>
              <input className="form-control" value={modal.username} onChange={(e) => setModal({ ...modal, username: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-control" value={modal.full_name} onChange={(e) => setModal({ ...modal, full_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" value={modal.email} onChange={(e) => setModal({ ...modal, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Role *</label>
              <select className="form-control" value={modal.role_id} onChange={(e) => setModal({ ...modal, role_id: e.target.value })} required>
                <option value="">— Select Role —</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">{modal.id ? 'New Password (leave blank to keep)' : 'Password *'}</label>
              <input type="password" className="form-control" value={modal.password} onChange={(e) => setModal({ ...modal, password: e.target.value })} required={!modal.id} />
            </div>
            <label className="checkbox-row">
              <input type="checkbox" checked={modal.is_active} onChange={(e) => setModal({ ...modal, is_active: e.target.checked })} />
              <span>Is Active</span>
            </label>
          </form>
        </Modal>
      )}
    </div>
  );
}
