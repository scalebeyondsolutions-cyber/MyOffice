import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';

export default function Events() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    event_type: 'Event',
    from_date: '',
    to_date: '',
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  const { addToast } = useToast();

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch(`/events?${params.toString()}`);
      setEvents(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, addToast]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const openAdd = () => {
    setEditing(null);
    setForm({ code: '', name: '', event_type: 'Event', from_date: '', to_date: '', is_active: true });
    setShowForm(true);
  };

  const openEdit = (ev) => {
    setEditing(ev);
    setForm({
      code: ev.code,
      name: ev.name,
      event_type: ev.event_type || 'Event',
      from_date: ev.from_date,
      to_date: ev.to_date,
      is_active: Boolean(ev.is_active),
    });
    setShowForm(true);
  };

  const saveEvent = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/events/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        addToast('Event updated', 'success');
      } else {
        await apiFetch('/events', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        addToast('Event added', 'success');
      }
      setShowForm(false);
      loadEvents();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Events</h1>
          <p className="page-subtitle">Manage organization events and schedules</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Events
        </button>
      </div>

      <div className="card card-flush">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search by Events..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Events</th>
                <th>Type</th>
                <th>From Date</th>
                <th>To Date</th>
                <th>Is Active</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">Loading events...</td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">No events found</td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id}>
                    <td><span className="badge badge-info">{ev.code}</span></td>
                    <td style={{ fontWeight: 600 }}>{ev.name}</td>
                    <td>
                      <span className={`badge ${ev.event_type === 'Meeting' ? 'badge-info' : 'badge-success'}`}>
                        {ev.event_type || 'Event'}
                      </span>
                    </td>
                    <td>{ev.from_date}</td>
                    <td>{ev.to_date}</td>
                    <td>
                      <span className={`badge ${ev.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {ev.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn primary"
                        title="Edit Event"
                        onClick={() => openEdit(ev)}
                      >
                        <Pencil size={16} />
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

      {showForm && (
        <Modal
          title={editing ? 'Edit Event' : 'Add Events'}
          onClose={() => setShowForm(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" form="event-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Event'}
              </button>
            </>
          }
        >
          <form id="event-form" onSubmit={saveEvent} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Code *</label>
              <input
                className="input"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. EVT004"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Event Name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Annual Day"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Type *</label>
              <select
                className="select"
                value={form.event_type}
                onChange={(e) => setForm({ ...form, event_type: e.target.value })}
              >
                <option value="Event">Event</option>
                <option value="Meeting">Meeting</option>
              </select>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">From Date *</label>
                <input
                  type="date"
                  className="input"
                  value={form.from_date}
                  onChange={(e) => setForm({ ...form, from_date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">To Date *</label>
                <input
                  type="date"
                  className="input"
                  value={form.to_date}
                  onChange={(e) => setForm({ ...form, to_date: e.target.value })}
                  required
                />
              </div>
            </div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Is Active
            </label>
          </form>
        </Modal>
      )}
    </div>
  );
}
