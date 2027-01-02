import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

export default function MyTasksPage() {
  const [tab, setTab] = useState('assignedToMe');
  const [assignedToMe, setAssignedToMe] = useState([]);
  const [assignedByMe, setAssignedByMe] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ assigned_to_employee_id: '', due_date: '', project: '', title: '', description: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      const res = await apiRequest('/company/my-tasks');
      setAssignedToMe(res.assignedToMe || []);
      setAssignedByMe(res.assignedByMe || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
    apiRequest('/company/employees-list').then((res) => setEmployees(res.data || [])).catch(() => {});
    apiRequest('/company/projects-list').then((res) => setProjects(res.data || [])).catch(() => {});
  }, []);

  const handleAddTask = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/company/tasks', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowAdd(false);
      setForm({ assigned_to_employee_id: '', due_date: '', project: '', title: '', description: '' });
      setSuccess('Task added and assigned.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const markComplete = async (id) => {
    try {
      await apiRequest(`/company/tasks/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Completed' }),
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const list = tab === 'assignedToMe' ? assignedToMe : assignedByMe;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Task</h1>
          <p className="page-subtitle">View tasks assigned to you and tasks you have assigned</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add Task
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tabs">
        <button className={`tab-btn ${tab === 'assignedToMe' ? 'active' : ''}`} onClick={() => setTab('assignedToMe')}>
          Assigned to Me ({assignedToMe.length})
        </button>
        <button className={`tab-btn ${tab === 'assignedByMe' ? 'active' : ''}`} onClick={() => setTab('assignedByMe')}>
          Assigned by Me ({assignedByMe.length})
        </button>
      </div>

      {list.length === 0 ? (
        <div className="card">
          <div className="empty-state">No tasks in this tab yet.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {list.map((t) => (
            <div className="card" key={t.id}>
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700 }}>{t.title}</h3>
                  <span className={`badge ${t.status === 'Completed' ? 'badge-success' : 'badge-danger'}`}>
                    {t.status}
                  </span>
                </div>
                {t.project && (
                  <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600, marginBottom: 6 }}>
                    Project: {t.project}
                  </div>
                )}
                {t.description && (
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>{t.description}</p>
                )}
                <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span>
                    {tab === 'assignedToMe'
                      ? `Assigned By: ${t.assigned_by_name || '—'}`
                      : `Assigned To: ${t.assigned_to_name || '—'}`}
                  </span>
                  <span>Due Date: {t.due_date || '—'}</span>
                </div>
                {tab === 'assignedToMe' && t.status === 'Pending' && (
                  <div style={{ marginTop: 12 }}>
                    <button className="btn btn-primary btn-sm" onClick={() => markComplete(t.id)}>
                      <CheckCircle2 size={14} /> Mark Completed
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <Modal
          title="Add Task"
          onClose={() => setShowAdd(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="add-task-form">Save Task</button>
            </>
          }
        >
          <form id="add-task-form" onSubmit={handleAddTask} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Assign To *</label>
              <select
                className="form-control"
                value={form.assigned_to_employee_id}
                onChange={(e) => setForm({ ...form, assigned_to_employee_id: e.target.value })}
                required
              >
                <option value="">— Select Employee —</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.name} ({e.emp_id})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-control"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Project</label>
              <select
                className="form-control"
                value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}
              >
                <option value="">— Select Project —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.project_name}>
                    {p.project_name} ({p.project_code || p.project_id})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Task *</label>
              <input
                className="form-control"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
