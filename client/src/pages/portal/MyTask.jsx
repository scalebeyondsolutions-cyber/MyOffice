import React, { useEffect, useState, useCallback } from 'react';
import { Plus, CheckCircle2, Clock } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';
import Modal from '../../components/Modal';

export default function MyTask() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('assigned_to_me');
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    assigned_to_user_id: '',
    due_date: '',
    project: '',
    task_title: '',
    description: '',
  });

  const loadTasks = useCallback(
    async (activeTab) => {
      setLoading(true);
      try {
        const res = await apiFetch(`/tasks/my?tab=${activeTab}`);
        setTasks(res || []);
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    loadTasks(tab);
  }, [tab, loadTasks]);

  useEffect(() => {
    apiFetch('/employees/user-options')
      .then((res) => setUsers(res || []))
      .catch(() => {});
  }, []);

  const openAdd = () => {
    setForm({
      assigned_to_user_id: '',
      due_date: '',
      project: '',
      task_title: '',
      description: '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/tasks', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      addToast('Task added and notification sent', 'success');
      setShowModal(false);
      loadTasks(tab);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      await apiFetch(`/tasks/${task.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      addToast(`Task marked as ${nextStatus}`, 'success');
      loadTasks(tab);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="page-subtitle">View tasks assigned to you and tasks you assigned</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Task
        </button>
      </div>

      <div className="card">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'assigned_to_me' ? 'active' : ''}`}
            onClick={() => setTab('assigned_to_me')}
          >
            Assigned to Me
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'assigned_by_me' ? 'active' : ''}`}
            onClick={() => setTab('assigned_by_me')}
          >
            Assigned by Me
          </button>
        </div>

        {loading ? (
          <div className="empty-state">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">No tasks found</div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: 14,
            }}
          >
            {tasks.map((task) => {
              const completed = task.status === 'Completed';
              return (
                <div
                  key={task.id}
                  style={{
                    border: '1px solid #e5e9f2',
                    borderRadius: 12,
                    padding: 16,
                    background: completed ? '#f8fafc' : '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <span className="badge badge-info">{task.project}</span>
                    <span className={`badge ${completed ? 'badge-success' : 'badge-warning'}`}>
                      {task.status}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
                    {task.task_title}
                  </div>
                  {task.description && (
                    <div style={{ fontSize: 13, color: '#475569' }}>{task.description}</div>
                  )}
                  <div style={{ fontSize: 12, color: '#64748b', display: 'flex', flexDirection: 'column', gap: 3, marginTop: 4 }}>
                    <div>
                      {tab === 'assigned_to_me'
                        ? `Assigned by: ${task.assigned_by_name}`
                        : `Assigned to: ${task.assigned_to_name}`}
                    </div>
                    <div>Due Date: {task.due_date || 'No due date'}</div>
                  </div>
                  <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${completed ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => toggleStatus(task)}
                    >
                      {completed ? (
                        <>
                          <Clock size={14} /> Mark Pending
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={14} /> Mark Completed
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <Modal
          title="Add New Task"
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" form="task-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Task'}
              </button>
            </>
          }
        >
          <form id="task-form" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Assign To *</label>
              <select
                className="select"
                value={form.assigned_to_user_id}
                onChange={(e) => setForm({ ...form, assigned_to_user_id: e.target.value })}
                required
              >
                <option value="">Select Employee</option>
                {users.map((u) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.name} {u.emp_id ? `(${u.emp_id})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Project *</label>
                <input
                  className="input"
                  value={form.project}
                  onChange={(e) => setForm({ ...form, project: e.target.value })}
                  placeholder="Project name"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="input"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Task *</label>
              <input
                className="input"
                value={form.task_title}
                onChange={(e) => setForm({ ...form, task_title: e.target.value })}
                placeholder="Task title"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Task details..."
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
