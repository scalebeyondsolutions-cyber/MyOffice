import React, { useEffect, useState } from 'react';
import { Eye, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const EMPTY_ITEM = { service_id: '', quantity: 1, tax_mode: 'Excluding GST', entered_amount: '' };

export default function QuotationsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ quotation_no: '', quotation_client: '', quotation_date_from: '', quotation_date_to: '' });
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    client_id: '',
    quotation_date: new Date().toISOString().slice(0, 10),
    quotation_no: '',
    notes: '',
    items: [{ ...EMPTY_ITEM }],
  });
  const [viewData, setViewData] = useState(null);
  const [error, setError] = useState('');

  const loadData = async (p = page, f = filters) => {
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25' });
      Object.entries(f).forEach(([k, v]) => { if (v) qs.set(k, v); });
      const res = await apiRequest(`/company/quotations?${qs}`);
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
      await apiRequest('/company/quotations', { method: 'POST', body: JSON.stringify(form) });
      setShowCreate(false);
      setForm({ client_id: '', quotation_date: new Date().toISOString().slice(0, 10), quotation_no: '', notes: '', items: [{ ...EMPTY_ITEM }] });
      loadData(1, filters);
    } catch (err) {
      setError(err.message);
    }
  };

  const openView = async (id) => {
    try {
      const res = await apiRequest(`/company/quotations/${id}`);
      setViewData(res);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quotations</h1>
          <p className="page-subtitle">Create, view, and print GST quotations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Create Quotation
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); loadData(1, filters); }} className="toolbar-left">
            <input className="form-control" style={{ width: 150 }} placeholder="Quotation No" value={filters.quotation_no} onChange={(e) => setFilters({ ...filters, quotation_no: e.target.value })} />
            <input className="form-control" style={{ width: 170 }} placeholder="Client Name" value={filters.quotation_client} onChange={(e) => setFilters({ ...filters, quotation_client: e.target.value })} />
            <input type="date" className="form-control" style={{ width: 145 }} value={filters.quotation_date_from} onChange={(e) => setFilters({ ...filters, quotation_date_from: e.target.value })} />
            <input type="date" className="form-control" style={{ width: 145 }} value={filters.quotation_date_to} onChange={(e) => setFilters({ ...filters, quotation_date_to: e.target.value })} />
            <button type="submit" className="btn btn-secondary"><Search size={14} /> Filter</button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Quotation No</th><th>Date</th><th>Client</th><th>Subtotal</th><th>GST Total</th><th>Grand Total</th><th>View</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 ? <tr><td colSpan="7" className="empty-state">No quotations found.</td></tr> : rows.map((q) => (
                <tr key={q.id}>
                  <td style={{ fontWeight: 600 }}>{q.quotation_no}</td>
                  <td>{q.quotation_date}</td>
                  <td>{q.client_name || '—'}</td>
                  <td>₹{Number(q.subtotal).toFixed(2)}</td>
                  <td>₹{Number(q.gst_total).toFixed(2)}</td>
                  <td style={{ fontWeight: 700 }}>₹{Number(q.grand_total).toFixed(2)}</td>
                  <td><button className="btn btn-secondary btn-sm" onClick={() => openView(q.id)}><Eye size={13} /> View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {showCreate && (
        <Modal
          title="Create Quotation"
          wide
          onClose={() => setShowCreate(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="qt-form">Save Quotation</button>
            </>
          }
        >
          <form id="qt-form" onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Client *</label>
                <select className="form-control" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} required>
                  <option value="">— Select Client —</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.client_name} ({c.client_id})</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Quotation Date *</label><input type="date" className="form-control" value={form.quotation_date} onChange={(e) => setForm({ ...form, quotation_date: e.target.value })} required /></div>
              <div className="form-group"><label className="form-label">Quotation No (optional auto)</label><input className="form-control" placeholder="Auto-generated if empty" value={form.quotation_no} onChange={(e) => setForm({ ...form, quotation_no: e.target.value })} /></div>
            </div>
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong>Service Line Items</strong>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm((f) => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }))}><Plus size={13} /> Add Line</button>
              </div>
              {form.items.map((it, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.8fr 0.7fr 1.1fr 1fr auto', gap: 8, marginBottom: 8 }}>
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
                  <button type="button" className="btn btn-danger btn-sm" disabled={form.items.length === 1} onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          </form>
        </Modal>
      )}

      {viewData && (
        <Modal
          title={`Quotation — ${viewData.quotation.quotation_no}`}
          wide
          onClose={() => setViewData(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => window.print()}><Printer size={14} /> Print</button>
              <button className="btn btn-primary" onClick={() => setViewData(null)}>Close</button>
            </>
          }
        >
          <div style={{ marginBottom: 14 }}>
            <strong>{viewData.quotation.client_name}</strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Date: {viewData.quotation.quotation_date}</div>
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
          <div style={{ marginTop: 14, textAlign: 'right', fontSize: 15 }}>
            Grand Total: <strong>₹{Number(viewData.quotation.grand_total).toFixed(2)}</strong>
          </div>
        </Modal>
      )}
    </div>
  );
}
