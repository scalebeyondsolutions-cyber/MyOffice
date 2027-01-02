import React, { useEffect, useState } from 'react';
import { CreditCard, Eye, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const EMPTY_ITEM = { service_id: '', quantity: 1, tax_mode: 'Excluding GST', entered_amount: '' };

export default function InvoicesPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ invoice_no: '', invoice_client: '', invoice_date_from: '', invoice_date_to: '' });
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [error, setError] = useState('');

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    client_id: '',
    invoice_date: new Date().toISOString().slice(0, 10),
    invoice_no: '',
    notes: '',
    items: [{ ...EMPTY_ITEM }],
  });

  // View modal
  const [viewData, setViewData] = useState(null);

  // Record payment modal
  const [payModal, setPayModal] = useState(null);

  const loadData = async (p = page, f = filters) => {
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25' });
      Object.entries(f).forEach(([k, v]) => { if (v) qs.set(k, v); });
      const res = await apiRequest(`/company/invoices?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    apiRequest('/company/clients-list').then((r) => setClients(r.data || [])).catch(() => {});
    apiRequest('/company/services-list').then((r) => setServices(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadData(page, filters);
  }, [page]);

  const updateItem = (idx, key, val) => {
    setForm((f) => ({
      ...f,
      items: f.items.map((it, i) => (i === idx ? { ...it, [key]: val } : it)),
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/company/invoices', { method: 'POST', body: JSON.stringify(form) });
      setShowCreate(false);
      setForm({ client_id: '', invoice_date: new Date().toISOString().slice(0, 10), invoice_no: '', notes: '', items: [{ ...EMPTY_ITEM }] });
      loadData(1, filters);
    } catch (err) {
      setError(err.message);
    }
  };

  const openView = async (id) => {
    try {
      const res = await apiRequest(`/company/invoices/${id}`);
      setViewData(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const recordPayment = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/company/payments', { method: 'POST', body: JSON.stringify(payModal) });
      setPayModal(null);
      loadData(page, filters);
      if (viewData?.invoice?.id === payModal.invoice_id) openView(payModal.invoice_id);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">GST Invoices</h1>
          <p className="page-subtitle">Create, view, print, and record payments on GST invoices</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Create Invoice
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); loadData(1, filters); }} className="toolbar-left">
            <input className="form-control" style={{ width: 140 }} placeholder="Invoice No" value={filters.invoice_no} onChange={(e) => setFilters({ ...filters, invoice_no: e.target.value })} />
            <input className="form-control" style={{ width: 170 }} placeholder="Client Name" value={filters.invoice_client} onChange={(e) => setFilters({ ...filters, invoice_client: e.target.value })} />
            <input type="date" className="form-control" style={{ width: 145 }} value={filters.invoice_date_from} onChange={(e) => setFilters({ ...filters, invoice_date_from: e.target.value })} />
            <input type="date" className="form-control" style={{ width: 145 }} value={filters.invoice_date_to} onChange={(e) => setFilters({ ...filters, invoice_date_to: e.target.value })} />
            <button type="submit" className="btn btn-secondary"><Search size={14} /> Filter</button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Invoice No</th><th>Date</th><th>Client</th><th>GST Total</th><th>Grand Total</th><th>Paid</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 ? <tr><td colSpan="8" className="empty-state">No invoices found.</td></tr> : rows.map((inv) => (
                <tr key={inv.id}>
                  <td style={{ fontWeight: 600 }}>{inv.invoice_no}</td>
                  <td>{inv.invoice_date}</td>
                  <td>{inv.client_name || '—'}</td>
                  <td>₹{Number(inv.gst_total).toFixed(2)}</td>
                  <td style={{ fontWeight: 700 }}>₹{Number(inv.grand_total).toFixed(2)}</td>
                  <td>₹{Number(inv.paid_total).toFixed(2)}</td>
                  <td><span className={`badge ${inv.status === 'Paid' ? 'badge-success' : inv.status === 'Partial' ? 'badge-info' : 'badge-danger'}`}>{inv.status}</span></td>
                  <td>
                    <div className="actions-cell">
                      <button className="btn btn-secondary btn-sm" onClick={() => openView(inv.id)}><Eye size={13} /> View</button>
                      {inv.status !== 'Paid' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            setPayModal({
                              invoice_id: inv.id,
                              invoice_no: inv.invoice_no,
                              balance: (Number(inv.grand_total) - Number(inv.paid_total)).toFixed(2),
                              payment_date: new Date().toISOString().slice(0, 10),
                              payment_amount: (Number(inv.grand_total) - Number(inv.paid_total)).toFixed(2),
                              payment_mode: 'Bank Transfer',
                              ref_no: '',
                            })
                          }
                        >
                          <CreditCard size={13} /> Pay
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {showCreate && (
        <Modal
          title="Create GST Invoice"
          wide
          onClose={() => setShowCreate(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="inv-form">Save Invoice</button>
            </>
          }
        >
          <form id="inv-form" onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Client *</label>
                <select className="form-control" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} required>
                  <option value="">— Select Client —</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.client_name} ({c.client_id})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Invoice Date *</label>
                <input type="date" className="form-control" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Invoice No (optional auto)</label>
                <input className="form-control" placeholder="Auto-generated if empty" value={form.invoice_no} onChange={(e) => setForm({ ...form, invoice_no: e.target.value })} />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong>Service Line Items</strong>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm((f) => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }))}>
                  <Plus size={13} /> Add Line
                </button>
              </div>
              {form.items.map((it, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.8fr 0.7fr 1.1fr 1fr auto', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                  <select className="form-control" value={it.service_id} onChange={(e) => updateItem(idx, 'service_id', e.target.value)} required>
                    <option value="">— Service —</option>
                    {services.map((s) => <option key={s.id} value={s.id}>{s.service_name} ({s.gst_percent}%)</option>)}
                  </select>
                  <input type="number" step="0.01" className="form-control" placeholder="Qty" value={it.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} required />
                  <select className="form-control" value={it.tax_mode} onChange={(e) => updateItem(idx, 'tax_mode', e.target.value)}>
                    <option value="Excluding GST">Excluding GST</option>
                    <option value="Including GST">Including GST</option>
                  </select>
                  <input type="number" step="0.01" className="form-control" placeholder="Unit Amt" value={it.entered_amount} onChange={(e) => updateItem(idx, 'entered_amount', e.target.value)} required />
                  <button type="button" className="btn btn-danger btn-sm" disabled={form.items.length === 1} onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}>
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </form>
        </Modal>
      )}

      {viewData && (
        <Modal
          title={`Invoice — ${viewData.invoice.invoice_no}`}
          wide
          onClose={() => setViewData(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => window.print()}><Printer size={14} /> Print</button>
              <button className="btn btn-primary" onClick={() => setViewData(null)}>Close</button>
            </>
          }
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <strong>{viewData.invoice.client_name}</strong>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                {viewData.invoice.client_address} {viewData.invoice.client_city} {viewData.invoice.client_state} {viewData.invoice.client_pincode}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 13 }}>
              <div>Date: <strong>{viewData.invoice.invoice_date}</strong></div>
              <div>Status: <strong>{viewData.invoice.status}</strong></div>
            </div>
          </div>
          <table className="data-table">
            <thead><tr><th>Service</th><th>Qty</th><th>Mode</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>Total</th></tr></thead>
            <tbody>
              {(viewData.items || []).map((it) => (
                <tr key={it.id}>
                  <td>{it.service_name}</td><td>{it.quantity}</td><td>{it.tax_mode}</td>
                  <td>₹{Number(it.taxable_amount).toFixed(2)}</td>
                  <td>₹{Number(it.cgst_amount).toFixed(2)}</td>
                  <td>₹{Number(it.sgst_amount).toFixed(2)}</td>
                  <td style={{ fontWeight: 600 }}>₹{Number(it.line_total).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 14, textAlign: 'right', fontSize: 14 }}>
            <div>Subtotal: <strong>₹{Number(viewData.invoice.subtotal).toFixed(2)}</strong></div>
            <div>GST Total: <strong>₹{Number(viewData.invoice.gst_total).toFixed(2)}</strong></div>
            <div style={{ fontSize: 16, marginTop: 4 }}>Grand Total: <strong>₹{Number(viewData.invoice.grand_total).toFixed(2)}</strong></div>
            <div style={{ color: '#16a34a' }}>Paid: ₹{Number(viewData.invoice.paid_total).toFixed(2)}</div>
            <div style={{ color: '#dc2626' }}>Balance: ₹{(Number(viewData.invoice.grand_total) - Number(viewData.invoice.paid_total)).toFixed(2)}</div>
          </div>
        </Modal>
      )}

      {payModal && (
        <Modal
          title={`Record Payment — ${payModal.invoice_no}`}
          onClose={() => setPayModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setPayModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="pay-form">Save Payment</button>
            </>
          }
        >
          <form id="pay-form" onSubmit={recordPayment} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Balance Due: <strong>₹{payModal.balance}</strong></div>
            <div className="form-group"><label className="form-label">Payment Date *</label><input type="date" className="form-control" value={payModal.payment_date} onChange={(e) => setPayModal({ ...payModal, payment_date: e.target.value })} required /></div>
            <div className="form-group"><label className="form-label">Payment Amount *</label><input type="number" step="0.01" className="form-control" value={payModal.payment_amount} onChange={(e) => setPayModal({ ...payModal, payment_amount: e.target.value })} required /></div>
            <div className="form-group">
              <label className="form-label">Payment Mode</label>
              <select className="form-control" value={payModal.payment_mode} onChange={(e) => setPayModal({ ...payModal, payment_mode: e.target.value })}>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI">UPI</option>
                <option value="Cheque">Cheque</option>
                <option value="Card">Card</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group"><label className="form-label">Reference No</label><input className="form-control" value={payModal.ref_no} onChange={(e) => setPayModal({ ...payModal, ref_no: e.target.value })} /></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
