import React, { useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const EMPTY = {
  lead_id: '',
  customer_name: '',
  project_name: '',
  telecaller_employee_id: '',
  followup_date: new Date().toISOString().slice(0, 10),
  followup_time: '10:00',
  followup_mode: 'Phone',
  contact_status: 'Connected',
  customer_response: 'Interested',
  discussion_notes: '',
  next_followup_date: '',
  next_followup_time: '',
  followup_status: 'Pending',
  lead_status: 'Contacted',
  remarks: '',
};

const LEAD_STATUSES = ['New', 'Assigned', 'Contacted', 'Qualified', 'Not Interested', 'Converted', 'Lost'];

export default function FollowUpsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [dateFilter, setDateFilter] = useState('');
  const [leads, setLeads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');

  const loadData = async (p = page, d = dateFilter) => {
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25' });
      if (d) qs.set('date', d);
      const res = await apiRequest(`/company/followups?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    apiRequest('/company/leads-list').then((r) => setLeads(r.data || [])).catch(() => {});
    apiRequest('/company/employees-list').then((r) => setEmployees(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadData(page, dateFilter);
  }, [page, dateFilter]);

  const selectLead = (leadId) => {
    const found = leads.find((l) => String(l.id) === String(leadId));
    setModal((m) => ({
      ...m,
      lead_id: leadId,
      customer_name: found?.customer_name || '',
      project_name: found?.project_name || '',
      lead_status: found?.lead_status || m.lead_status,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/followups/${modal.id}`, { method: 'PUT', body: JSON.stringify(modal) });
      } else {
        await apiRequest('/company/followups', { method: 'POST', body: JSON.stringify(modal) });
      }
      setModal(null);
      loadData(page, dateFilter);
    } catch (err) {
      setError(err.message);
    }
  };

  const up = (k, v) => setModal((m) => ({ ...m, [k]: v }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Today&apos;s Follow-ups</h1>
          <p className="page-subtitle">Telecalling workspace — auto-fetches Customer &amp; Project from Lead</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input type="date" className="form-control" style={{ width: 165 }} value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); setPage(1); }} />
          <button className="btn btn-primary" onClick={() => setModal({ ...EMPTY })}>
            <Plus size={16} /> Add Follow-up
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Follow-up ID</th>
                <th>Lead</th>
                <th>Customer</th>
                <th>Project</th>
                <th>Telecaller</th>
                <th>Date / Time</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan="9" className="empty-state">No follow-ups found.</td></tr>
              ) : (
                rows.map((f) => (
                  <tr key={f.id}>
                    <td style={{ fontWeight: 600 }}>{f.followup_id}</td>
                    <td>{f.lead_code}</td>
                    <td>{f.customer_name || '—'}</td>
                    <td>{f.project_name || '—'}</td>
                    <td>{f.telecaller_name || '—'}</td>
                    <td>{f.followup_date} {f.followup_time}</td>
                    <td>{f.followup_mode}</td>
                    <td><span className={`badge ${f.followup_status === 'Completed' ? 'badge-success' : 'badge-info'}`}>{f.followup_status}</span></td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => setModal({ ...EMPTY, ...f, lead_id: f.lead_id || '', telecaller_employee_id: f.telecaller_employee_id || '' })}>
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
          title={modal.id ? `Edit Follow-up — ${modal.followup_id}` : 'Add Follow-up'}
          wide
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="fu-form">Save Follow-up</button>
            </>
          }
        >
          <form id="fu-form" onSubmit={handleSave} className="form-grid">
            <div className="form-group">
              <label className="form-label">Lead ID *</label>
              <select className="form-control" value={modal.lead_id} onChange={(e) => selectLead(e.target.value)} required>
                <option value="">— Select Lead —</option>
                {leads.map((l) => <option key={l.id} value={l.id}>{l.lead_id} — {l.lead_title}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Customer Name (Auto-fetch)</label>
              <input className="form-control" value={modal.customer_name || ''} readOnly style={{ background: 'var(--surface-muted)' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Project Name (Auto-fetch)</label>
              <input className="form-control" value={modal.project_name || ''} readOnly style={{ background: 'var(--surface-muted)' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Telecaller Name</label>
              <select className="form-control" value={modal.telecaller_employee_id} onChange={(e) => up('telecaller_employee_id', e.target.value)}>
                <option value="">— Select Telecaller —</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Follow-up Date *</label>
              <input type="date" className="form-control" value={modal.followup_date || ''} onChange={(e) => up('followup_date', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Follow-up Time</label>
              <input type="time" className="form-control" value={modal.followup_time || ''} onChange={(e) => up('followup_time', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Follow-up Mode</label>
              <select className="form-control" value={modal.followup_mode} onChange={(e) => up('followup_mode', e.target.value)}>
                <option value="Phone">Phone</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Email">Email</option>
                <option value="Direct Visit">Direct Visit</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Contact Status</label>
              <select className="form-control" value={modal.contact_status} onChange={(e) => up('contact_status', e.target.value)}>
                <option value="Connected">Connected</option>
                <option value="Not Connected">Not Connected</option>
                <option value="Busy">Busy</option>
                <option value="Switched Off">Switched Off</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Customer Response</label>
              <select className="form-control" value={modal.customer_response} onChange={(e) => up('customer_response', e.target.value)}>
                <option value="Interested">Interested</option>
                <option value="Not Interested">Not Interested</option>
                <option value="Need Time">Need Time</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Next Follow-up Date</label>
              <input type="date" className="form-control" value={modal.next_followup_date || ''} onChange={(e) => up('next_followup_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Next Follow-up Time</label>
              <input type="time" className="form-control" value={modal.next_followup_time || ''} onChange={(e) => up('next_followup_time', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Follow-up Status</label>
              <select className="form-control" value={modal.followup_status} onChange={(e) => up('followup_status', e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Lead Status</label>
              <select className="form-control" value={modal.lead_status} onChange={(e) => up('lead_status', e.target.value)}>
                {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">Discussion Notes</label>
              <textarea className="form-control" value={modal.discussion_notes || ''} onChange={(e) => up('discussion_notes', e.target.value)} />
            </div>
            <div className="form-group full">
              <label className="form-label">Remarks</label>
              <textarea className="form-control" value={modal.remarks || ''} onChange={(e) => up('remarks', e.target.value)} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
