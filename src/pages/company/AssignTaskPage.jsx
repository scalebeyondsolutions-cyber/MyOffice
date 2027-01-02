import React, { useEffect, useState } from 'react';
import { Download, Plus, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export default function AssignTaskPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [form, setForm] = useState({ assigned_to_employee_id: '', due_date: '', project: '', title: '', description: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bulkResult, setBulkResult] = useState(null);

  const loadTasks = async (p = page) => {
    try {
      const res = await apiRequest(`/company/tasks?page=${p}&limit=25`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    apiRequest('/company/employees-list').then((res) => setEmployees(res.data || [])).catch(() => {});
    apiRequest('/company/projects-list').then((res) => setProjects(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadTasks(page);
  }, [page]);

  const handleAssign = async (e) => {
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
      setSuccess('Task assigned successfully.');
      loadTasks(1);
    } catch (err) {
      setError(err.message);
    }
  };

  const downloadTemplate = async () => {
    try {
      const token = localStorage.getItem('myoffice_token');
      const res = await fetch(`${API_BASE}/company/tasks/template`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to download template');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bulk_tasks_template.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBulkResult(null);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const jsonRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
      const res = await apiRequest('/company/tasks/bulk', {
        method: 'POST',
        body: JSON.stringify({ rows: jsonRows }),
      });
      setBulkResult(res);
      loadTasks(1);
    } catch (err) {
      setError(err.message || 'Failed to import Excel file');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Assign Task</h1>
          <p className="page-subtitle">Assign tasks individually or bulk import from an Excel sheet</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={() => { setBulkResult(null); setShowBulk(true); }}>
            <Upload size={15} /> Bulk Upload
          </button>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Assign New Task
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Assigned To</th>
                <th>Project</th>
                <th>Task</th>
                <th>Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan="6" className="empty-state">No tasks assigned yet.</td></tr>
              ) : (
                rows.map((t) => (
                  <tr key={t.id}>
                    <td>{t.task_date || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{t.assigned_to_name || '—'}</td>
                    <td>{t.project || '—'}</td>
                    <td>{t.title}</td>
                    <td>{t.due_date || '—'}</td>
                    <td>
                      <span className={`badge ${t.status === 'Completed' ? 'badge-success' : 'badge-danger'}`}>
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {showAdd && (
        <Modal
          title="Assign New Task"
          onClose={() => setShowAdd(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="assign-task-form">Assign Task</button>
            </>
          }
        >
          <form id="assign-task-form" onSubmit={handleAssign} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Assign To *</label>
              <select className="form-control" value={form.assigned_to_employee_id} onChange={(e) => setForm({ ...form, assigned_to_employee_id: e.target.value })} required>
                <option value="">— Select Employee —</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.name} ({emp.emp_id})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Project</label>
              <select className="form-control" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
                <option value="">— Select Project —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.project_name}>{p.project_name} ({p.project_code || p.project_id})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input type="date" className="form-control" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Task *</label>
              <input className="form-control" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}

      {showBulk && (
        <Modal
          title="Bulk Upload Tasks (Excel)"
          onClose={() => setShowBulk(false)}
          footer={<button className="btn btn-secondary" onClick={() => setShowBulk(false)}>Close</button>}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Download the model Excel template below. It contains a <strong>Tasks</strong> sheet plus separate reference sheets for <strong>Employees_Ref</strong> (employee codes) and <strong>Projects_Ref</strong> (project codes).
            </p>
            <button type="button" className="btn btn-secondary" onClick={downloadTemplate} style={{ alignSelf: 'flex-start' }}>
              <Download size={15} /> Download Model Excel File (.xlsx)
            </button>

            <div className="form-group">
              <label className="form-label">Upload Filled Excel File (.xlsx / .xls)</label>
              <input type="file" accept=".xlsx,.xls" className="form-control" onChange={handleExcelUpload} />
            </div>

            {bulkResult && (
              <div className="alert alert-success">
                <strong>{bulkResult.message}</strong>
                {bulkResult.errors?.length > 0 && (
                  <ul style={{ marginTop: 8, paddingLeft: 18 }}>
                    {bulkResult.errors.map((er, i) => (
                      <li key={i} style={{ color: '#dc2626', fontSize: 12 }}>{er}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
