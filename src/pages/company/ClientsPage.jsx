import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Pagination from '../../components/Pagination.jsx';

export default function ClientsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const loadData = async (p = page, s = search) => {
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', search: s });
      const res = await apiRequest(`/company/clients?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData(page, search);
  }, [page]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-subtitle">Manage clients, contacts, linked leads, invoices, and payments</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/sales/client/new')}>
          <Plus size={16} /> Add Client
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); loadData(1, search); }} className="toolbar-left">
            <input className="form-control" style={{ width: 260 }} placeholder="Search client name, ID, mobile..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="submit" className="btn btn-secondary"><Search size={14} /> Search</button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Client ID</th>
                <th>Type</th>
                <th>Client Name</th>
                <th>Contact Person</th>
                <th>Mobile</th>
                <th>Status</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan="7" className="empty-state">No clients found.</td></tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.client_id}</td>
                    <td>{c.client_type}</td>
                    <td style={{ fontWeight: 600 }}>{c.client_name}</td>
                    <td>{c.contact_person || '—'}</td>
                    <td>{c.mobile_number || '—'}</td>
                    <td><span className={`badge ${c.customer_status === 'Active' ? 'badge-success' : 'badge-danger'}`}>{c.customer_status}</span></td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/sales/client/${c.id}/edit`)}>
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
    </div>
  );
}
