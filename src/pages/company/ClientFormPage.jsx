import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Save } from 'lucide-react';
import { apiRequest } from '../../api/client.js';

const STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Tamil Nadu',
  'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Other',
];

const EMPTY = {
  client_type: 'Business',
  client_name: '',
  contact_person: '',
  mobile_number: '',
  alternate_mobile: '',
  email_address: '',
  address: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
  customer_status: 'Active',
};

export default function ClientFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [tab, setTab] = useState('details');
  const [form, setForm] = useState(EMPTY);
  const [contacts, setContacts] = useState([]);
  const [leads, setLeads] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [contactForm, setContactForm] = useState({ id: null, contact_name: '', designation: '', mobile_number: '', email_id: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadClient = async (cid) => {
    const res = await apiRequest(`/company/clients/${cid}`);
    if (res.client) setForm({ ...EMPTY, ...res.client });
    setContacts(res.contacts || []);
    setLeads(res.leads || []);
    setInvoices(res.invoices || []);
    setPayments(res.payments || []);
  };

  useEffect(() => {
    if (isEdit) loadClient(id).catch((e) => setError(e.message));
  }, [id, isEdit]);

  const up = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const saveDetails = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (isEdit) {
        await apiRequest(`/company/clients/${id}`, { method: 'PUT', body: JSON.stringify(form) });
        setSuccess('Client details updated.');
      } else {
        const res = await apiRequest('/company/clients', { method: 'POST', body: JSON.stringify(form) });
        navigate(`/sales/client/${res.id}/edit`, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const saveContact = async (e) => {
    e.preventDefault();
    try {
      if (contactForm.id) {
        await apiRequest(`/company/clients/contacts/${contactForm.id}`, { method: 'PUT', body: JSON.stringify(contactForm) });
      } else {
        await apiRequest(`/company/clients/${id}/contacts`, { method: 'POST', body: JSON.stringify(contactForm) });
      }
      setContactForm({ id: null, contact_name: '', designation: '', mobile_number: '', email_id: '' });
      await loadClient(id);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEdit ? `Client — ${form.client_name}` : 'Add Client'}</h1>
          <p className="page-subtitle">{form.client_id ? `Client ID: ${form.client_id}` : 'Client ID will be auto-generated'}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/sales/client')}>
          <ArrowLeft size={15} /> Back to Clients
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tabs">
        <button className={`tab-btn ${tab === 'details' ? 'active' : ''}`} onClick={() => setTab('details')}>Details</button>
        {isEdit && (
          <>
            <button className={`tab-btn ${tab === 'contacts' ? 'active' : ''}`} onClick={() => setTab('contacts')}>Contacts ({contacts.length})</button>
            <button className={`tab-btn ${tab === 'leads' ? 'active' : ''}`} onClick={() => setTab('leads')}>Leads ({leads.length})</button>
            <button className={`tab-btn ${tab === 'invoices' ? 'active' : ''}`} onClick={() => setTab('invoices')}>Invoices ({invoices.length})</button>
            <button className={`tab-btn ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>Payments ({payments.length})</button>
          </>
        )}
      </div>

      {tab === 'details' && (
        <form onSubmit={saveDetails} className="card">
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Client Type</label>
                <select className="form-control" value={form.client_type} onChange={(e) => up('client_type', e.target.value)}>
                  <option value="Individual">Individual</option>
                  <option value="Business">Business</option>
                  <option value="Institution">Institution</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Client Name *</label>
                <input className="form-control" value={form.client_name} onChange={(e) => up('client_name', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Person</label>
                <input className="form-control" value={form.contact_person || ''} onChange={(e) => up('contact_person', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Mobile Number</label>
                <input type="number" className="form-control" value={form.mobile_number || ''} onChange={(e) => up('mobile_number', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Alternate Mobile</label>
                <input type="number" className="form-control" value={form.alternate_mobile || ''} onChange={(e) => up('alternate_mobile', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="form-control" value={form.email_address || ''} onChange={(e) => up('email_address', e.target.value)} />
              </div>
              <div className="form-group full">
                <label className="form-label">Address</label>
                <textarea className="form-control" value={form.address || ''} onChange={(e) => up('address', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-control" value={form.city || ''} onChange={(e) => up('city', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">District</label>
                <input className="form-control" value={form.district || ''} onChange={(e) => up('district', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <select className="form-control" value={form.state || ''} onChange={(e) => up('state', e.target.value)}>
                  <option value="">— Select State —</option>
                  {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Pincode</label>
                <input type="number" className="form-control" value={form.pincode || ''} onChange={(e) => up('pincode', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Status</label>
                <select className="form-control" value={form.customer_status || 'Active'} onChange={(e) => up('customer_status', e.target.value)}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary"><Save size={15} /> {isEdit ? 'Update Client' : 'Save Client'}</button>
            </div>
          </div>
        </form>
      )}

      {tab === 'contacts' && (
        <div className="card">
          <div className="card-body">
            <form onSubmit={saveContact} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: 10, alignItems: 'end', marginBottom: 18 }}>
              <div className="form-group"><label className="form-label">Contact Name *</label><input className="form-control" value={contactForm.contact_name} onChange={(e) => setContactForm({ ...contactForm, contact_name: e.target.value })} required /></div>
              <div className="form-group"><label className="form-label">Designation</label><input className="form-control" value={contactForm.designation} onChange={(e) => setContactForm({ ...contactForm, designation: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Mobile Number</label><input className="form-control" value={contactForm.mobile_number} onChange={(e) => setContactForm({ ...contactForm, mobile_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Email Id</label><input className="form-control" value={contactForm.email_id} onChange={(e) => setContactForm({ ...contactForm, email_id: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary"><Plus size={14} /> {contactForm.id ? 'Update' : 'Add'}</button>
            </form>
            <table className="data-table">
              <thead><tr><th>Contact Name</th><th>Designation</th><th>Mobile</th><th>Email Id</th><th>Edit</th></tr></thead>
              <tbody>
                {contacts.length === 0 ? <tr><td colSpan="5" className="empty-state">No contacts yet.</td></tr> : contacts.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.contact_name}</td><td>{c.designation}</td><td>{c.mobile_number}</td><td>{c.email_id}</td>
                    <td><button className="btn btn-secondary btn-sm" onClick={() => setContactForm(c)}><Pencil size={12} /> Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'leads' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Lead ID</th><th>Title</th><th>Project</th><th>Budget</th><th>Status</th></tr></thead>
            <tbody>
              {leads.length === 0 ? <tr><td colSpan="5" className="empty-state">No leads linked.</td></tr> : leads.map((l) => (
                <tr key={l.id}><td>{l.lead_id}</td><td>{l.lead_title}</td><td>{l.project_name || '—'}</td><td>₹{Number(l.estimated_budget || 0).toLocaleString()}</td><td><span className="badge badge-info">{l.lead_status}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'invoices' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Invoice No</th><th>Date</th><th>Total</th><th>Paid</th><th>Status</th></tr></thead>
            <tbody>
              {invoices.length === 0 ? <tr><td colSpan="5" className="empty-state">No invoices for this client.</td></tr> : invoices.map((inv) => (
                <tr key={inv.id}><td style={{ fontWeight: 600 }}>{inv.invoice_no}</td><td>{inv.invoice_date}</td><td>₹{Number(inv.grand_total).toFixed(2)}</td><td>₹{Number(inv.paid_total).toFixed(2)}</td><td><span className="badge badge-info">{inv.status}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'payments' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Invoice No</th><th>Date</th><th>Amount</th><th>Mode</th><th>Ref No</th></tr></thead>
            <tbody>
              {payments.length === 0 ? <tr><td colSpan="5" className="empty-state">No payments recorded.</td></tr> : payments.map((p) => (
                <tr key={p.id}><td>{p.invoice_no}</td><td>{p.payment_date}</td><td>₹{Number(p.payment_amount).toFixed(2)}</td><td>{p.payment_mode}</td><td>{p.ref_no || '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
