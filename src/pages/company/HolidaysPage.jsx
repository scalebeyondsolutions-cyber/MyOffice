import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

export default function HolidaysPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);

  const loadData = async (p = page, s = search) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '25', search: s });
      const res = await apiRequest(`/company/holidays?${qs}`);
      setRows(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page, search);
  }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadData(1, search);
  };

  const saveHoliday = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/holidays/${modal.id}`, {
          method: 'PUT',
          body: JSON.stringify(modal),
        });
      } else {
        await apiRequest('/company/holidays', {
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

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Holidays</h1>
          <p className="page-subtitle">Manage company holidays calendar</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ code: '', name: '', holiday_date: '', is_active: true })}>
          <Plus size={16} /> Add Holiday
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <form onSubmit={handleSearch} className="toolbar-left">
            <input
              type="text"
              className="form-control"
              style={{ width: 250 }}
              placeholder="Search Holidays..."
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
                <th>Code</th>
                <th>Holiday</th>
                <th>Date</th>
                <th>Is Active</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="empty-state">Loading holidays...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="5" className="empty-state">No holidays found.</td></tr>
              ) : (
                rows.map((h) => (
                  <tr key={h.id}>
                    <td style={{ fontWeight: 600 }}>{h.code}</td>
                    <td>{h.name}</td>
                    <td>{h.holiday_date}</td>
                    <td>
                      <span className={`badge ${h.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {h.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setModal({ id: h.id, code: h.code, name: h.name, holiday_date: h.holiday_date, is_active: Boolean(h.is_active) })}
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
          title={modal.id ? 'Edit Holiday' : 'Add Holiday'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="holiday-form">Save</button>
            </>
          }
        >
          <form id="holiday-form" onSubmit={saveHoliday} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Code *</label>
              <input className="form-control" value={modal.code} onChange={(e) => setModal({ ...modal, code: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Holiday *</label>
              <input className="form-control" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input type="date" className="form-control" value={modal.holiday_date} onChange={(e) => setModal({ ...modal, holiday_date: e.target.value })} required />
            </div>
            <label className="checkbox-row">
              <input type="checkbox" checked={modal.is_active} onChange={(e) => setModal({ ...modal, is_active: e.target.checked })} />
              <span>Is Active</span>
            </label>
          </form>
        </Modal>
      )}
    </div>
  );
}
