import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

const EMPTY = {
  code: '',
  hsn_code: '',
  service_name: '',
  gst_percent: 18,
  sgst_percent: 9,
  cgst_percent: 9,
  description: '',
};

export default function ServicesPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ service_code: '', service_hsn: '', service_name: '' });
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');

  const loadData = async (p = page, f = filters) => {
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', ...f });
      const res = await apiRequest(`/company/services?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData(page, filters);
  }, [page]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/services/${modal.id}`, { method: 'PUT', body: JSON.stringify(modal) });
      } else {
        await apiRequest('/company/services', { method: 'POST', body: JSON.stringify(modal) });
      }
      setModal(null);
      loadData(page, filters);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGstChange = (val) => {
    const gst = Number(val) || 0;
    setModal((m) => ({ ...m, gst_percent: val, cgst_percent: gst / 2, sgst_percent: gst / 2 }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Service / Products</h1>
          <p className="page-subtitle">Maintain billable services, HSN/SAC codes, and GST rates</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ ...EMPTY })}>
          <Plus size={16} /> Add Service / Product
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); loadData(1, filters); }} className="toolbar-left">
            <input className="form-control" style={{ width: 150 }} placeholder="Service Code" value={filters.service_code} onChange={(e) => setFilters({ ...filters, service_code: e.target.value })} />
            <input className="form-control" style={{ width: 150 }} placeholder="HSN Code" value={filters.service_hsn} onChange={(e) => setFilters({ ...filters, service_hsn: e.target.value })} />
            <input className="form-control" style={{ width: 200 }} placeholder="Service Name" value={filters.service_name} onChange={(e) => setFilters({ ...filters, service_name: e.target.value })} />
            <button type="submit" className="btn btn-secondary"><Search size={14} /> Search</button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Code</th><th>HSN Code</th><th>Service Name</th><th>GST %</th><th>CGST %</th><th>SGST %</th><th>Edit</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 ? <tr><td colSpan="7" className="empty-state">No services found.</td></tr> : rows.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600 }}>{s.code}</td>
                  <td>{s.hsn_code || '—'}</td>
                  <td style={{ fontWeight: 600 }}>{s.service_name}</td>
                  <td>{s.gst_percent}%</td>
                  <td>{s.cgst_percent}%</td>
                  <td>{s.sgst_percent}%</td>
                  <td><button className="btn btn-secondary btn-sm" onClick={() => setModal({ ...EMPTY, ...s })}><Pencil size={13} /> Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {modal && (
        <Modal
          title={modal.id ? 'Edit Service / Product' : 'Add Service / Product'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="svc-form">Save</button>
            </>
          }
        >
          <form id="svc-form" onSubmit={handleSave} className="form-grid">
            <input type="hidden" value={modal.id || ''} />
            <div className="form-group"><label className="form-label">Code *</label><input className="form-control" value={modal.code} onChange={(e) => setModal({ ...modal, code: e.target.value })} required /></div>
            <div className="form-group"><label className="form-label">HSN/SAC Code</label><input className="form-control" value={modal.hsn_code || ''} onChange={(e) => setModal({ ...modal, hsn_code: e.target.value })} /></div>
            <div className="form-group full"><label className="form-label">Service Name *</label><input className="form-control" value={modal.service_name} onChange={(e) => setModal({ ...modal, service_name: e.target.value })} required /></div>
            <div className="form-group"><label className="form-label">GST %</label><input type="number" step="0.01" className="form-control" value={modal.gst_percent} onChange={(e) => handleGstChange(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">CGST %</label><input type="number" step="0.01" className="form-control" value={modal.cgst_percent} onChange={(e) => setModal({ ...modal, cgst_percent: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">SGST %</label><input type="number" step="0.01" className="form-control" value={modal.sgst_percent} onChange={(e) => setModal({ ...modal, sgst_percent: e.target.value })} /></div>
            <div className="form-group full"><label className="form-label">Description</label><textarea className="form-control" value={modal.description || ''} onChange={(e) => setModal({ ...modal, description: e.target.value })} /></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
