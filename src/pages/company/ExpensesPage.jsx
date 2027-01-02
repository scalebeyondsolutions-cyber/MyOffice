import React, { useEffect, useState } from 'react';
import { Eye, Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const EMPTY = {
  expense_type: '',
  expense_date: new Date().toISOString().slice(0, 10),
  vendor_name: '',
  vendor_no: '',
  gst_no: '',
  bill_no: '',
  amount: '',
  gst_amount: 0,
  paid_amount: 0,
};

export default function ExpensesPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [error, setError] = useState('');

  const loadData = async (p = page, s = search) => {
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', search: s });
      const res = await apiRequest(`/company/expenses?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData(page, search);
  }, [page]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/expenses/${modal.id}`, { method: 'PUT', body: JSON.stringify(modal) });
      } else {
        await apiRequest('/company/expenses', { method: 'POST', body: JSON.stringify(modal) });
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
          <h1 className="page-title">Expenses</h1>
          <p className="page-subtitle">Record vendor expenses, GST, paid amount, and pending balances</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ ...EMPTY })}>
          <Plus size={16} /> Add Expense
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); loadData(1, search); }} className="toolbar-left">
            <input className="form-control" style={{ width: 250 }} placeholder="Search type, vendor, bill no..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="submit" className="btn btn-secondary"><Search size={14} /> Search</button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Date</th><th>Expense Type</th><th>Vendor</th><th>Bill No</th><th>Total</th><th>Paid</th><th>Pending</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 ? <tr><td colSpan="8" className="empty-state">No expenses found.</td></tr> : rows.map((ex) => (
                <tr key={ex.id}>
                  <td>{ex.expense_date}</td>
                  <td style={{ fontWeight: 600 }}>{ex.expense_type}</td>
                  <td>{ex.vendor_name || '—'}</td>
                  <td>{ex.bill_no || '—'}</td>
                  <td style={{ fontWeight: 700 }}>₹{Number(ex.total_amount).toFixed(2)}</td>
                  <td style={{ color: '#16a34a' }}>₹{Number(ex.paid_amount).toFixed(2)}</td>
                  <td style={{ color: Number(ex.pending_amount) > 0 ? '#dc2626' : '#16a34a', fontWeight: 600 }}>₹{Number(ex.pending_amount).toFixed(2)}</td>
                  <td>
                    <div className="actions-cell">
                      <button className="btn btn-secondary btn-sm" onClick={() => setViewItem(ex)}><Eye size={13} /></button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setModal({ ...EMPTY, ...ex })}><Pencil size={13} /> Edit</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {modal && (
        <Modal
          title={modal.id ? 'Edit Expense' : 'Add Expense'}
          wide
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="exp-form">Save Expense</button>
            </>
          }
        >
          <form id="exp-form" onSubmit={handleSave} className="form-grid">
            <div className="form-group"><label className="form-label">Expense Type *</label><input className="form-control" value={modal.expense_type} onChange={(e) => up('expense_type', e.target.value)} required /></div>
            <div className="form-group"><label className="form-label">Expense Date *</label><input type="date" className="form-control" value={modal.expense_date} onChange={(e) => up('expense_date', e.target.value)} required /></div>
            <div className="form-group"><label className="form-label">Vendor Name</label><input className="form-control" value={modal.vendor_name || ''} onChange={(e) => up('vendor_name', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Vendor Contact No</label><input className="form-control" value={modal.vendor_no || ''} onChange={(e) => up('vendor_no', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Vendor GST No</label><input className="form-control" value={modal.gst_no || ''} onChange={(e) => up('gst_no', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Bill No</label><input className="form-control" value={modal.bill_no || ''} onChange={(e) => up('bill_no', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Amount (Before GST)</label><input type="number" step="0.01" className="form-control" value={modal.amount} onChange={(e) => up('amount', e.target.value)} required /></div>
            <div className="form-group"><label className="form-label">GST Amount</label><input type="number" step="0.01" className="form-control" value={modal.gst_amount} onChange={(e) => up('gst_amount', e.target.value)} /></div>
            {modal.id && (
              <div className="form-group"><label className="form-label">Paid Amount</label><input type="number" step="0.01" className="form-control" value={modal.paid_amount} onChange={(e) => up('paid_amount', e.target.value)} /></div>
            )}
          </form>
        </Modal>
      )}

      {viewItem && (
        <Modal
          title={`Expense Detail — ${viewItem.expense_type}`}
          onClose={() => setViewItem(null)}
          footer={<button className="btn btn-primary" onClick={() => setViewItem(null)}>Close</button>}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
            <div><strong>Date:</strong> {viewItem.expense_date}</div>
            <div><strong>Vendor:</strong> {viewItem.vendor_name || '—'} ({viewItem.vendor_no || '—'})</div>
            <div><strong>GST No:</strong> {viewItem.gst_no || '—'} | <strong>Bill No:</strong> {viewItem.bill_no || '—'}</div>
            <div><strong>Pre-GST Amount:</strong> ₹{Number(viewItem.amount).toFixed(2)}</div>
            <div><strong>GST Amount:</strong> ₹{Number(viewItem.gst_amount).toFixed(2)}</div>
            <div><strong>Total Amount:</strong> ₹{Number(viewItem.total_amount).toFixed(2)}</div>
            <div><strong>Paid Amount:</strong> ₹{Number(viewItem.paid_amount).toFixed(2)}</div>
            <div><strong>Pending Amount:</strong> ₹{Number(viewItem.pending_amount).toFixed(2)}</div>
          </div>
        </Modal>
      )}
    </div>
  );
}
