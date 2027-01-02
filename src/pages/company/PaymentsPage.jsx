import React, { useEffect, useState } from 'react';
import { Printer, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Pagination from '../../components/Pagination.jsx';

export default function PaymentsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    payment_invoice_no: '',
    payment_client: '',
    payment_date_from: '',
    payment_date_to: '',
    payment_sort: 'date',
    payment_direction: 'desc',
  });
  const [error, setError] = useState('');

  const loadData = async (p = page, f = filters) => {
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25' });
      Object.entries(f).forEach(([k, v]) => { if (v) qs.set(k, v); });
      const res = await apiRequest(`/company/payments?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData(page, filters);
  }, [page]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Payments</h1>
          <p className="page-subtitle">View, filter, sort, and print recorded invoice payments</p>
        </div>
        <button className="btn btn-secondary" onClick={() => window.print()}>
          <Printer size={15} /> Print
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); loadData(1, filters); }} className="toolbar-left">
            <input className="form-control" style={{ width: 130 }} placeholder="Invoice No" value={filters.payment_invoice_no} onChange={(e) => setFilters({ ...filters, payment_invoice_no: e.target.value })} />
            <input className="form-control" style={{ width: 160 }} placeholder="Client Name" value={filters.payment_client} onChange={(e) => setFilters({ ...filters, payment_client: e.target.value })} />
            <input type="date" className="form-control" style={{ width: 140 }} value={filters.payment_date_from} onChange={(e) => setFilters({ ...filters, payment_date_from: e.target.value })} />
            <input type="date" className="form-control" style={{ width: 140 }} value={filters.payment_date_to} onChange={(e) => setFilters({ ...filters, payment_date_to: e.target.value })} />
            <select className="form-control" style={{ width: 130 }} value={filters.payment_sort} onChange={(e) => setFilters({ ...filters, payment_sort: e.target.value })}>
              <option value="date">Sort: Date</option>
              <option value="invoice_no">Invoice No</option>
              <option value="client">Client</option>
              <option value="amount">Amount</option>
              <option value="mode">Mode</option>
              <option value="ref_no">Ref No</option>
            </select>
            <select className="form-control" style={{ width: 100 }} value={filters.payment_direction} onChange={(e) => setFilters({ ...filters, payment_direction: e.target.value })}>
              <option value="desc">Desc</option>
              <option value="asc">Asc</option>
            </select>
            <button type="submit" className="btn btn-secondary"><Search size={14} /> Apply</button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Date</th><th>Invoice No</th><th>Client</th><th>Amount</th><th>Payment Mode</th><th>Ref No</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 ? <tr><td colSpan="6" className="empty-state">No payments recorded.</td></tr> : rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.payment_date}</td>
                  <td style={{ fontWeight: 600 }}>{p.invoice_no}</td>
                  <td>{p.client_name}</td>
                  <td style={{ fontWeight: 700, color: '#16a34a' }}>₹{Number(p.payment_amount).toFixed(2)}</td>
                  <td><span className="badge badge-info">{p.payment_mode}</span></td>
                  <td>{p.ref_no || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}
