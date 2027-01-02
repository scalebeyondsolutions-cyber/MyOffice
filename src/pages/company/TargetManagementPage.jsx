import React, { useEffect, useState } from 'react';
import { Pencil, Save } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function TargetManagementPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Edit modal
  const [editEmp, setEditEmp] = useState(null);
  const [months, setMonths] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadData = async (y = year) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/company/targets?year=${y}`);
      setRows(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(year);
  }, [year]);

  const openEdit = async (empRow) => {
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest(`/company/targets/${empRow.employee_id}?year=${year}`);
      setEditEmp(res.employee);
      setMonths(res.months || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const updateMonth = (idx, key, val) => {
    setMonths((prev) => prev.map((m, i) => (i === idx ? { ...m, [key]: val } : m)));
  };

  const saveTargets = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/company/targets/${editEmp.id}`, {
        method: 'PUT',
        body: JSON.stringify({ year, months }),
      });
      setSuccess(`Targets saved for ${editEmp.name}.`);
      setEditEmp(null);
      loadData(year);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Target Management</h1>
          <p className="page-subtitle">Manage yearly and monthly targets and achievements for all employees</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label className="form-label" style={{ margin: 0 }}>Year:</label>
          <input
            type="number"
            className="form-control"
            style={{ width: 110 }}
            value={year}
            onChange={(e) => setYear(Number(e.target.value) || new Date().getFullYear())}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee Name</th>
                <th>Yearly Target</th>
                <th>Achieved</th>
                <th>Monthly Target</th>
                <th>Achieved</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="empty-state">Loading targets...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="6" className="empty-state">No employees found.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.employee_id}>
                    <td style={{ fontWeight: 600 }}>{r.name} ({r.emp_id})</td>
                    <td>₹{Number(r.yearly_target).toLocaleString()}</td>
                    <td style={{ color: '#16a34a', fontWeight: 600 }}>₹{Number(r.yearly_achieved).toLocaleString()}</td>
                    <td>₹{Number(r.monthly_target).toLocaleString()}</td>
                    <td style={{ color: '#2563eb', fontWeight: 600 }}>₹{Number(r.monthly_achieved).toLocaleString()}</td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(r)}>
                        <Pencil size={13} /> Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editEmp && (
        <Modal
          title={`Edit Target — ${editEmp.name} (${year})`}
          wide
          onClose={() => setEditEmp(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setEditEmp(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="target-form" disabled={saving}>
                <Save size={14} /> {saving ? 'Saving...' : 'Save Targets'}
              </button>
            </>
          }
        >
          <div style={{ background: 'var(--surface-muted)', padding: '12px 16px', borderRadius: 10, marginBottom: 16, border: '1px solid var(--border)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, fontSize: 13 }}>
            <div><strong>Employee ID:</strong> {editEmp.emp_id}</div>
            <div><strong>Name:</strong> {editEmp.name}</div>
            <div><strong>Designation:</strong> {editEmp.designation || '—'}</div>
            <div><strong>Department:</strong> {editEmp.department || '—'}</div>
          </div>

          <form id="target-form" onSubmit={saveTargets}>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Target</th>
                    <th>Achieved</th>
                  </tr>
                </thead>
                <tbody>
                  {months.map((m, idx) => (
                    <tr key={m.month}>
                      <td style={{ fontWeight: 600 }}>{MONTH_NAMES[m.month - 1]}</td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="form-control"
                          value={m.target_amount}
                          onChange={(e) => updateMonth(idx, 'target_amount', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="form-control"
                          value={m.achieved_amount}
                          onChange={(e) => updateMonth(idx, 'achieved_amount', e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
