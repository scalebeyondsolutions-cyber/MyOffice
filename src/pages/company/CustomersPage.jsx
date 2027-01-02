import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Puducherry', 'Other',
];

const EMPTY = {
  customer_type: 'Business',
  customer_name: '',
  contact_person: '',
  mobile_number: '',
  alternate_mobile: '',
  email_address: '',
  address: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
  customer_category: '',
  lead_source: 'Field Visit',
  visited_by_employee_id: '',
  visit_date: '',
  visit_notes: '',
  next_visit_date: '',
  customer_status: 'Active',
};

export default function CustomersPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (p = page, s = search) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', search: s });
      const res = await apiRequest(`/company/customers?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest('/company/master-data-by-name/Customer Category/values').then((res) => setCategories(res.data || [])).catch(() => {});
    apiRequest('/company/employees-list').then((res) => setEmployees(res.data || [])).catch(() => {});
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
        await apiRequest(`/company/customers/${modal.id}`, {
          method: 'PUT',
          body: JSON.stringify(modal),
        });
      } else {
        await apiRequest('/company/customers', {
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
          <h1 className="page-title">Customer</h1>
          <p className="page-subtitle">CRM customer directory (separate from lead creation)</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ ...EMPTY })}>
          <Plus size={16} /> Add Customer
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
              placeholder="Search by Name, ID, or Mobile..."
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
                <th>Customer ID</th>
                <th>Type</th>
                <th>Customer Name</th>
                <th>Contact Person</th>
                <th>Mobile</th>
                <th>Category</th>
                <th>Status</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="empty-state">Loading customers...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="8" className="empty-state">No customers found.</td></tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.customer_id}</td>
                    <td>{c.customer_type}</td>
                    <td style={{ fontWeight: 600 }}>{c.customer_name}</td>
                    <td>{c.contact_person || '—'}</td>
                    <td>{c.mobile_number || '—'}</td>
                    <td>{c.customer_category || '—'}</td>
                    <td>
                      <span className={`badge ${c.customer_status === 'Active' ? 'badge-success' : 'badge-danger'}`}>
                        {c.customer_status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setModal({ ...EMPTY, ...c, visited_by_employee_id: c.visited_by_employee_id || '' })}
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
          title={modal.id ? `Edit Customer — ${modal.customer_id}` : 'Add Customer (ID Auto-generated)'}
          wide
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="customer-form">Save Customer</button>
            </>
          }
        >
          <form id="customer-form" onSubmit={handleSave} className="form-grid">
            <div className="form-group">
              <label className="form-label">Customer Type</label>
              <select className="form-control" value={modal.customer_type} onChange={(e) => up('customer_type', e.target.value)}>
                <option value="Individual">Individual</option>
                <option value="Business">Business</option>
                <option value="Institution">Institution</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Customer Name *</label>
              <input className="form-control" value={modal.customer_name} onChange={(e) => up('customer_name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Contact Person</label>
              <input className="form-control" value={modal.contact_person || ''} onChange={(e) => up('contact_person', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Mobile Number</label>
              <input type="number" className="form-control" value={modal.mobile_number || ''} onChange={(e) => up('mobile_number', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Alternate Mobile</label>
              <input type="number" className="form-control" value={modal.alternate_mobile || ''} onChange={(e) => up('alternate_mobile', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-control" value={modal.email_address || ''} onChange={(e) => up('email_address', e.target.value)} />
            </div>
            <div className="form-group full">
              <label className="form-label">Address</label>
              <textarea className="form-control" value={modal.address || ''} onChange={(e) => up('address', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">City</label>
              <input className="form-control" value={modal.city || ''} onChange={(e) => up('city', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">District</label>
              <input className="form-control" value={modal.district || ''} onChange={(e) => up('district', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">State</label>
              <select className="form-control" value={modal.state || ''} onChange={(e) => up('state', e.target.value)}>
                <option value="">— Select State —</option>
                {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Pincode</label>
              <input type="number" className="form-control" value={modal.pincode || ''} onChange={(e) => up('pincode', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Customer Category (Master Data)</label>
              <select className="form-control" value={modal.customer_category || ''} onChange={(e) => up('customer_category', e.target.value)}>
                <option value="">— Select Category —</option>
                {categories.map((cat) => <option key={cat.id} value={cat.value_name}>{cat.value_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Lead Source</label>
              <select className="form-control" value={modal.lead_source || 'Field Visit'} onChange={(e) => up('lead_source', e.target.value)}>
                <option value="Field Visit">Field Visit</option>
                <option value="Reference">Reference</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Visited By</label>
              <select className="form-control" value={modal.visited_by_employee_id || ''} onChange={(e) => up('visited_by_employee_id', e.target.value)}>
                <option value="">— Select Employee —</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Visit Date</label>
              <input type="date" className="form-control" value={modal.visit_date || ''} onChange={(e) => up('visit_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Next Visit Date</label>
              <input type="date" className="form-control" value={modal.next_visit_date || ''} onChange={(e) => up('next_visit_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Customer Status</label>
              <select className="form-control" value={modal.customer_status || 'Active'} onChange={(e) => up('customer_status', e.target.value)}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">Visit Notes</label>
              <textarea className="form-control" value={modal.visit_notes || ''} onChange={(e) => up('visit_notes', e.target.value)} />
            </div>
            {modal.created_at && (
              <div className="form-group full" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Created Date: {String(modal.created_at).slice(0, 19).replace('T', ' ')}
              </div>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
}
