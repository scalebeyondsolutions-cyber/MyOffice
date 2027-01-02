import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const EMPTY = {
  customer_id: '',
  project_id: '',
  lead_title: '',
  lead_description: '',
  requirement_details: '',
  estimated_budget: '',
  expected_closing_date: '',
  lead_priority: 'Medium',
  lead_source: 'Field Visit',
  created_by_employee_id: '',
  assigned_to_employee_id: '',
  lead_status: 'New',
};

const LEAD_STATUSES = ['New', 'Assigned', 'Contacted', 'Qualified', 'Not Interested', 'Converted', 'Lost'];

export default function LeadsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');

  const loadData = async (p = page, s = search) => {
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', search: s });
      const res = await apiRequest(`/company/leads?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    apiRequest('/company/customers-list').then((r) => setCustomers(r.data || [])).catch(() => {});
    apiRequest('/company/projects-list').then((r) => setProjects(r.data || [])).catch(() => {});
    apiRequest('/company/employees-list').then((r) => setEmployees(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadData(page, search);
  }, [page]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/leads/${modal.id}`, { method: 'PUT', body: JSON.stringify(modal) });
      } else {
        await apiRequest('/company/leads', { method: 'POST', body: JSON.stringify(modal) });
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
          <h1 className="page-title">Leads</h1>
          <p className="page-subtitle">Customer → Project → Requirements → Assign to Telecaller</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ ...EMPTY })}>
          <Plus size={16} /> Add Lead
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); loadData(1, search); }} className="toolbar-left">
            <input className="form-control" style={{ width: 260 }} placeholder="Search lead title, ID, customer..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="submit" className="btn btn-secondary"><Search size={14} /> Search</button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Lead ID</th>
                <th>Customer</th>
                <th>Project</th>
                <th>Lead Title</th>
                <th>Priority</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan="8" className="empty-state">No leads found.</td></tr>
              ) : (
                rows.map((l) => (
                  <tr key={l.id}>
                    <td style={{ fontWeight: 600 }}>{l.lead_id}</td>
                    <td>{l.customer_name || '—'}</td>
                    <td>{l.project_name || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{l.lead_title}</td>
                    <td><span className="badge badge-info">{l.lead_priority}</span></td>
                    <td>{l.assigned_to_name || '—'}</td>
                    <td><span className={`badge ${l.lead_status === 'Converted' ? 'badge-success' : l.lead_status === 'Lost' || l.lead_status === 'Not Interested' ? 'badge-danger' : 'badge-info'}`}>{l.lead_status}</span></td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => setModal({ ...EMPTY, ...l, customer_id: l.customer_id || '', project_id: l.project_id || '', created_by_employee_id: l.created_by_employee_id || '', assigned_to_employee_id: l.assigned_to_employee_id || '' })}>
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
          title={modal.id ? `Edit Lead — ${modal.lead_id}` : 'Add Lead (ID Auto-generated)'}
          wide
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="lead-form">Save Lead</button>
            </>
          }
        >
          <form id="lead-form" onSubmit={handleSave} className="form-grid">
            <div className="form-group">
              <label className="form-label">Customer</label>
              <select className="form-control" value={modal.customer_id} onChange={(e) => up('customer_id', e.target.value)}>
                <option value="">— Select Customer —</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.customer_name} ({c.customer_id})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Project</label>
              <select className="form-control" value={modal.project_id} onChange={(e) => up('project_id', e.target.value)}>
                <option value="">— Select Project —</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.project_name} ({p.project_id})</option>)}
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">Lead Title *</label>
              <input className="form-control" value={modal.lead_title} onChange={(e) => up('lead_title', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Estimated Budget</label>
              <input type="number" step="0.01" className="form-control" value={modal.estimated_budget || ''} onChange={(e) => up('estimated_budget', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Expected Closing Date</label>
              <input type="date" className="form-control" value={modal.expected_closing_date || ''} onChange={(e) => up('expected_closing_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Lead Priority</label>
              <select className="form-control" value={modal.lead_priority} onChange={(e) => up('lead_priority', e.target.value)}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Lead Source</label>
              <select className="form-control" value={modal.lead_source} onChange={(e) => up('lead_source', e.target.value)}>
                <option value="Field Visit">Field Visit</option>
                <option value="Reference">Reference</option>
                <option value="Website">Website</option>
                <option value="Social Media">Social Media</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Created By (Marketing Employee)</label>
              <select className="form-control" value={modal.created_by_employee_id} onChange={(e) => up('created_by_employee_id', e.target.value)}>
                <option value="">— Select Employee —</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assigned To (Telecaller)</label>
              <select className="form-control" value={modal.assigned_to_employee_id} onChange={(e) => up('assigned_to_employee_id', e.target.value)}>
                <option value="">— Select Telecaller —</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Lead Status</label>
              <select className="form-control" value={modal.lead_status} onChange={(e) => up('lead_status', e.target.value)}>
                {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">Lead Description</label>
              <textarea className="form-control" value={modal.lead_description || ''} onChange={(e) => up('lead_description', e.target.value)} />
            </div>
            <div className="form-group full">
              <label className="form-label">Requirement Details</label>
              <textarea className="form-control" value={modal.requirement_details || ''} onChange={(e) => up('requirement_details', e.target.value)} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
