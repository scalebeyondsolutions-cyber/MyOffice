import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Pagination from '../../components/Pagination.jsx';

export default function EventsPage() {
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
      const res = await apiRequest(`/company/events?${qs}`);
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

  const saveEvent = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/events/${modal.id}`, {
          method: 'PUT',
          body: JSON.stringify(modal),
        });
      } else {
        await apiRequest('/company/events', {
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
          <h1 className="page-title">Events</h1>
          <p className="page-subtitle">Manage company events and schedules</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ code: '', name: '', from_date: '', to_date: '', is_active: true })}>
          <Plus size={16} /> Add Event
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
              placeholder="Search Events..."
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
                <th>Event</th>
                <th>From Date</th>
                <th>To Date</th>
                <th>Is Active</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="empty-state">Loading events...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="6" className="empty-state">No events found.</td></tr>
              ) : (
                rows.map((ev) => (
                  <tr key={ev.id}>
                    <td style={{ fontWeight: 600 }}>{ev.code}</td>
                    <td>{ev.name}</td>
                    <td>{ev.from_date}</td>
                    <td>{ev.to_date}</td>
                    <td>
                      <span className={`badge ${ev.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {ev.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setModal({
                            id: ev.id,
                            code: ev.code,
                            name: ev.name,
                            from_date: ev.from_date,
                            to_date: ev.to_date,
                            is_active: Boolean(ev.is_active),
                          })
                        }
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
          title={modal.id ? 'Edit Event' : 'Add Event'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="event-form">Save</button>
            </>
          }
        >
          <form id="event-form" onSubmit={saveEvent} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Code *</label>
              <input className="form-control" value={modal.code} onChange={(e) => setModal({ ...modal, code: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Event *</label>
              <input className="form-control" value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">From Date *</label>
              <input type="date" className="form-control" value={modal.from_date} onChange={(e) => setModal({ ...modal, from_date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">To Date *</label>
              <input type="date" className="form-control" value={modal.to_date} onChange={(e) => setModal({ ...modal, to_date: e.target.value })} required />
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
