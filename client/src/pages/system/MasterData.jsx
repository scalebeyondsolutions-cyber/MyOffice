import React, { useEffect, useState } from 'react';
import { Plus, Pencil, List } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';
import Modal from '../../components/Modal';

export default function MasterData() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', is_active: true });

  const [activeMaster, setActiveMaster] = useState(null);
  const [values, setValues] = useState([]);
  const [editingVal, setEditingVal] = useState(null);
  const [valForm, setValForm] = useState({
    value_code: '',
    value_name: '',
    sequence_order: 1,
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  const { addToast } = useToast();

  const loadMasterData = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/master-data');
      setItems(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMasterData();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', code: '', description: '', is_active: true });
    setShowForm(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      code: item.code,
      description: item.description || '',
      is_active: Boolean(item.is_active),
    });
    setShowForm(true);
  };

  const saveMaster = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/master-data/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        addToast('Master data updated', 'success');
      } else {
        await apiFetch('/master-data', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        addToast('Master data added', 'success');
      }
      setShowForm(false);
      loadMasterData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openValues = async (master) => {
    setActiveMaster(master);
    setEditingVal(null);
    setValForm({ value_code: '', value_name: '', sequence_order: 1, is_active: true });
    try {
      const data = await apiFetch(`/master-data/${master.id}/values`);
      setValues(data);
      setValForm((prev) => ({ ...prev, sequence_order: data.length + 1 }));
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveValue = async (e) => {
    e.preventDefault();
    if (!activeMaster) return;
    setSaving(true);
    try {
      if (editingVal) {
        await apiFetch(`/master-data/${activeMaster.id}/values/${editingVal.id}`, {
          method: 'PUT',
          body: JSON.stringify(valForm),
        });
        addToast('Value updated', 'success');
      } else {
        await apiFetch(`/master-data/${activeMaster.id}/values`, {
          method: 'POST',
          body: JSON.stringify(valForm),
        });
        addToast('Value added', 'success');
      }
      const data = await apiFetch(`/master-data/${activeMaster.id}/values`);
      setValues(data);
      setEditingVal(null);
      setValForm({
        value_code: '',
        value_name: '',
        sequence_order: data.length + 1,
        is_active: true,
      });
      loadMasterData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEditValue = (v) => {
    setEditingVal(v);
    setValForm({
      value_code: v.value_code,
      value_name: v.value_name,
      sequence_order: v.sequence_order,
      is_active: Boolean(v.is_active),
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Master Data</h1>
          <p className="page-subtitle">Configure dropdown lookup tables and their values</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Master Data
        </button>
      </div>

      <div className="card card-flush">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Master Data</th>
                <th>Code</th>
                <th>Description</th>
                <th>Status</th>
                <th>Values</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-state">Loading master data...</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">No master data found</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td><span className="badge badge-info">{item.code}</span></td>
                    <td style={{ color: '#64748b' }}>{item.description || '—'}</td>
                    <td>
                      <span className={`badge ${item.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {item.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn primary"
                        title="Manage Values"
                        onClick={() => openValues(item)}
                      >
                        <List size={18} />
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn primary"
                        title="Edit Master Data"
                        onClick={() => openEdit(item)}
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
      </div>

      {showForm && (
        <Modal
          title={editing ? 'Edit Master Data' : 'Add Master Data'}
          onClose={() => setShowForm(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" form="md-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </>
          }
        >
          <form id="md-form" onSubmit={saveMaster} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Master Data Name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Title"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Code (auto-generated if blank)</label>
              <input
                className="input"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. TITLE"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input
                className="input"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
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

      {activeMaster && (
        <Modal
          size="lg"
          title={`Values — ${activeMaster.name}`}
          onClose={() => setActiveMaster(null)}
        >
          <form
            onSubmit={saveValue}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1.4fr 0.7fr auto auto',
              gap: 10,
              alignItems: 'end',
              marginBottom: 18,
              padding: 14,
              background: '#f9fafc',
              borderRadius: 8,
              border: '1px solid #e5e9f2',
            }}
          >
            <div className="form-group">
              <label className="form-label">Value Code</label>
              <input
                className="input"
                value={valForm.value_code}
                onChange={(e) => setValForm({ ...valForm, value_code: e.target.value })}
                placeholder="e.g. MR"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Value Name *</label>
              <input
                className="input"
                value={valForm.value_name}
                onChange={(e) => setValForm({ ...valForm, value_name: e.target.value })}
                placeholder="e.g. Mr."
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Seq Order</label>
              <input
                type="number"
                className="input"
                value={valForm.sequence_order}
                onChange={(e) => setValForm({ ...valForm, sequence_order: Number(e.target.value) })}
              />
            </div>
            <label className="checkbox-label" style={{ paddingBottom: 8 }}>
              <input
                type="checkbox"
                checked={valForm.is_active}
                onChange={(e) => setValForm({ ...valForm, is_active: e.target.checked })}
              />
              Active
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {editingVal ? 'Update' : 'Add'}
              </button>
              {editingVal && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setEditingVal(null);
                    setValForm({
                      value_code: '',
                      value_name: '',
                      sequence_order: values.length + 1,
                      is_active: true,
                    });
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Value Code</th>
                  <th>Value Name</th>
                  <th>Sequence Order</th>
                  <th>Is Active</th>
                  <th>Edit</th>
                </tr>
              </thead>
              <tbody>
                {values.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-state">No values added yet</td>
                  </tr>
                ) : (
                  values.map((v) => (
                    <tr key={v.id}>
                      <td><span className="badge badge-info">{v.value_code}</span></td>
                      <td style={{ fontWeight: 500 }}>{v.value_name}</td>
                      <td>{v.sequence_order}</td>
                      <td>
                        <span className={`badge ${v.is_active ? 'badge-success' : 'badge-danger'}`}>
                          {v.is_active ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn primary"
                          onClick={() => startEditValue(v)}
                        >
                          <Pencil size={15} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}
