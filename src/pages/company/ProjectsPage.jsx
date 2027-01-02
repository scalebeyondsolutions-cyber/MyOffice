import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const EMPTY = {
  project_name: '',
  project_code: '',
  project_description: '',
  project_category: '',
  estimated_value: '',
  start_date: '',
  end_date: '',
  project_status: 'Active',
};

export default function ProjectsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (p = page, s = search) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', search: s });
      const res = await apiRequest(`/company/projects?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest('/company/master-data-by-name/Project Category/values').then((res) => setCategories(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadData(page, search);
  }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadData(1, search);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/projects/${modal.id}`, {
          method: 'PUT',
          body: JSON.stringify(modal),
        });
      } else {
        await apiRequest('/company/projects', {
          method: 'POST',
          body: JSON.stringify(modal),
        });
      }
      setModal(null);
      loadData(page, search);
    } catch (err) {
      setError(err.message);
    }
  };

  const up = (k, v) => setModal((m) => ({ ...m, [k]: v }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage CRM project catalog used during lead creation</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ ...EMPTY })}>
          <Plus size={16} /> Add Project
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
              placeholder="Search by Project Name or Code..."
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
                <th>Project ID</th>
                <th>Project Name</th>
                <th>Project Code</th>
                <th>Category</th>
                <th>Est. Value</th>
                <th>Status</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="empty-state">Loading projects...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="7" className="empty-state">No projects found.</td></tr>
              ) : (
                rows.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.project_id}</td>
                    <td style={{ fontWeight: 600 }}>{p.project_name}</td>
                    <td>{p.project_code || '—'}</td>
                    <td>{p.project_category || '—'}</td>
                    <td>{p.estimated_value ? `₹${Number(p.estimated_value).toLocaleString()}` : '—'}</td>
                    <td>
                      <span className={`badge ${p.project_status === 'Active' ? 'badge-success' : 'badge-danger'}`}>
                        {p.project_status}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => setModal({ ...EMPTY, ...p })}>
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
          title={modal.id ? `Edit Project — ${modal.project_id}` : 'Add Project (ID Auto-generated)'}
          wide
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="project-form">Save Project</button>
            </>
          }
        >
          <form id="project-form" onSubmit={handleSave} className="form-grid">
            <div className="form-group">
              <label className="form-label">Project Name *</label>
              <input className="form-control" value={modal.project_name} onChange={(e) => up('project_name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Project Code</label>
              <input className="form-control" value={modal.project_code || ''} onChange={(e) => up('project_code', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Project Category (Master Data)</label>
              <select className="form-control" value={modal.project_category || ''} onChange={(e) => up('project_category', e.target.value)}>
                <option value="">— Select Category —</option>
                {categories.map((cat) => <option key={cat.id} value={cat.value_name}>{cat.value_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Estimated Project Value</label>
              <input type="number" step="0.01" className="form-control" value={modal.estimated_value || ''} onChange={(e) => up('estimated_value', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Project Start Date</label>
              <input type="date" className="form-control" value={modal.start_date || ''} onChange={(e) => up('start_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Project End Date</label>
              <input type="date" className="form-control" value={modal.end_date || ''} onChange={(e) => up('end_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Project Status</label>
              <select className="form-control" value={modal.project_status || 'Active'} onChange={(e) => up('project_status', e.target.value)}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">Project Description</label>
              <textarea className="form-control" value={modal.project_description || ''} onChange={(e) => up('project_description', e.target.value)} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
