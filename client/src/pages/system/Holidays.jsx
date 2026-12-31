import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';

export default function Holidays() {
  const [holidays, setHolidays] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ code: '', name: '', holiday_date: '', is_active: true });
  const [saving, setSaving] = useState(false);

  const { addToast } = useToast();

  const loadHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch(`/holidays?${params.toString()}`);
      setHolidays(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, addToast]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  const openAdd = () => {
    setEditing(null);
    setForm({ code: '', name: '', holiday_date: '', is_active: true });
    setShowForm(true);
  };

  const openEdit = (h) => {
    setEditing(h);
    setForm({
      code: h.code,
      name: h.name,
      holiday_date: h.holiday_date,
      is_active: Boolean(h.is_active),
    });
    setShowForm(true);
  };

  const saveHoliday = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/holidays/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        addToast('Holiday updated', 'success');
      } else {
        await apiFetch('/holidays', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        addToast('Holiday added', 'success');
      }
      setShowForm(false);
      loadHolidays();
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
          <h1 className="page-title">Holidays</h1>
          <p className="page-subtitle">Manage company holidays calendar</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Holidays
        </button>
      </div>

      <div className="card card-flush">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search by Holidays..."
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
                <th>Holidays</th>
                <th>Date</th>
                <th>Is Active</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="empty-state">Loading holidays...</td>
                </tr>
              ) : holidays.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">No holidays found</td>
                </tr>
              ) : (
                holidays.map((h) => (
                  <tr key={h.id}>
                    <td><span className="badge badge-info">{h.code}</span></td>
                    <td style={{ fontWeight: 600 }}>{h.name}</td>
                    <td>{h.holiday_date}</td>
                    <td>
                      <span className={`badge ${h.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {h.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn primary"
                        title="Edit Holiday"
                        onClick={() => openEdit(h)}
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
          title={editing ? 'Edit Holiday' : 'Add Holidays'}
          onClose={() => setShowForm(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" form="holiday-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Holiday'}
              </button>
            </>
          }
        >
          <form id="holiday-form" onSubmit={saveHoliday} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Code *</label>
              <input
                className="input"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. HOL006"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Holiday Name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Pongal"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="input"
                value={form.holiday_date}
                onChange={(e) => setForm({ ...form, holiday_date: e.target.value })}
                required
              />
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
