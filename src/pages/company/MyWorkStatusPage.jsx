import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

export default function MyWorkStatusPage() {
  const [rows, setRows] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    work_date: new Date().toISOString().slice(0, 10),
    project: '',
    work_done: '',
    description: '',
  });
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/company/my-work-status');
      setRows(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    apiRequest('/company/projects-list').then((res) => setProjects(res.data || [])).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/company/my-work-status', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowAdd(false);
      setForm({ work_date: new Date().toISOString().slice(0, 10), project: '', work_done: '', description: '' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Work Status</h1>
          <p className="page-subtitle">Log and review your daily work status updates</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add Work Status
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Project</th>
                <th>Work Done</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="empty-state">Loading work status...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="4" className="empty-state">No work status entries yet.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600 }}>{r.work_date}</td>
                    <td>{r.project || '—'}</td>
                    <td>{r.work_done}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{r.description || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <Modal
          title="Add Work Status"
          onClose={() => setShowAdd(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="ws-form">Save</button>
            </>
          }
        >
          <form id="ws-form" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input type="date" className="form-control" value={form.work_date} onChange={(e) => setForm({ ...form, work_date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Project</label>
              <select className="form-control" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
                <option value="">— Select Project —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.project_name}>
                    {p.project_name} ({p.project_code || p.project_id})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Work Done *</label>
              <input className="form-control" value={form.work_done} onChange={(e) => setForm({ ...form, work_done: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
