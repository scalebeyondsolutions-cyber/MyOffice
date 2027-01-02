import React, { useEffect, useState } from 'react';
import { List, Pencil, Plus } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

export default function MasterDataPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add/Edit Master Data modal
  const [mdModal, setMdModal] = useState(null);

  // Values popup modal
  const [activeMd, setActiveMd] = useState(null);
  const [values, setValues] = useState([]);
  const [valForm, setValForm] = useState({ id: null, value_code: '', value_name: '', sequence_order: 1, is_active: true });

  const loadMasterData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/company/master-data');
      setRows(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMasterData();
  }, []);

  const saveMasterData = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (mdModal.id) {
        await apiRequest(`/company/master-data/${mdModal.id}`, {
          method: 'PUT',
          body: JSON.stringify(mdModal),
        });
        setSuccess('Master Data updated.');
      } else {
        await apiRequest('/company/master-data', {
          method: 'POST',
          body: JSON.stringify(mdModal),
        });
        setSuccess('Master Data added.');
      }
      setMdModal(null);
      loadMasterData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openValuesModal = async (md) => {
    setActiveMd(md);
    setValForm({ id: null, value_code: '', value_name: '', sequence_order: 1, is_active: true });
    try {
      const res = await apiRequest(`/company/master-data/${md.id}/values`);
      setValues(res.data || []);
      setValForm((v) => ({ ...v, sequence_order: (res.data?.length || 0) + 1 }));
    } catch (err) {
      setError(err.message);
    }
  };

  const saveValue = async (e) => {
    e.preventDefault();
    try {
      if (valForm.id) {
        await apiRequest(`/company/master-data/values/${valForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(valForm),
        });
      } else {
        await apiRequest(`/company/master-data/${activeMd.id}/values`, {
          method: 'POST',
          body: JSON.stringify(valForm),
        });
      }
      const res = await apiRequest(`/company/master-data/${activeMd.id}/values`);
      setValues(res.data || []);
      setValForm({ id: null, value_code: '', value_name: '', sequence_order: (res.data?.length || 0) + 1, is_active: true });
      loadMasterData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Master Data</h1>
          <p className="page-subtitle">Manage dropdown categories and values used across the application</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setMdModal({ name: '', description: '', is_active: true })}
        >
          <Plus size={16} /> Add Master Data
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Master Data</th>
                <th>Details</th>
                <th>Values</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="empty-state">Loading master data...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="5" className="empty-state">No master data found.</td></tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={r.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{r.description || '—'}</td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => openValuesModal(r)}>
                        <List size={14} /> Values ({r.value_count})
                      </button>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setMdModal({ id: r.id, name: r.name, description: r.description || '', is_active: Boolean(r.is_active) })}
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
      </div>

      {mdModal && (
        <Modal
          title={mdModal.id ? 'Edit Master Data' : 'Add Master Data'}
          onClose={() => setMdModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setMdModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="md-form">Save</button>
            </>
          }
        >
          <form id="md-form" onSubmit={saveMasterData} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Master Data Name *</label>
              <input
                className="form-control"
                value={mdModal.name}
                onChange={(e) => setMdModal({ ...mdModal, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Details / Description</label>
              <textarea
                className="form-control"
                value={mdModal.description}
                onChange={(e) => setMdModal({ ...mdModal, description: e.target.value })}
              />
            </div>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={mdModal.is_active}
                onChange={(e) => setMdModal({ ...mdModal, is_active: e.target.checked })}
              />
              <span>Is Active</span>
            </label>
          </form>
        </Modal>
      )}

      {activeMd && (
        <Modal
          title={`Values — ${activeMd.name}`}
          wide
          onClose={() => setActiveMd(null)}
        >
          <form
            onSubmit={saveValue}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1.4fr 0.7fr auto auto',
              gap: 10,
              alignItems: 'end',
              marginBottom: 18,
              paddingBottom: 16,
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div className="form-group">
              <label className="form-label">Value Code *</label>
              <input
                className="form-control"
                value={valForm.value_code}
                onChange={(e) => setValForm({ ...valForm, value_code: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Value Name *</label>
              <input
                className="form-control"
                value={valForm.value_name}
                onChange={(e) => setValForm({ ...valForm, value_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Seq Order</label>
              <input
                type="number"
                className="form-control"
                value={valForm.sequence_order}
                onChange={(e) => setValForm({ ...valForm, sequence_order: Number(e.target.value) })}
              />
            </div>
            <label className="checkbox-row" style={{ paddingBottom: 8 }}>
              <input
                type="checkbox"
                checked={valForm.is_active}
                onChange={(e) => setValForm({ ...valForm, is_active: e.target.checked })}
              />
              <span>Active</span>
            </label>
            <button type="submit" className="btn btn-primary">
              {valForm.id ? 'Update' : 'Add'}
            </button>
          </form>

          <div className="table-wrap">
            <table className="data-table">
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
                  <tr><td colSpan="5" className="empty-state">No values added yet.</td></tr>
                ) : (
                  values.map((v) => (
                    <tr key={v.id}>
                      <td style={{ fontWeight: 600 }}>{v.value_code}</td>
                      <td>{v.value_name}</td>
                      <td>{v.sequence_order}</td>
                      <td>
                        <span className={`badge ${v.is_active ? 'badge-success' : 'badge-danger'}`}>
                          {v.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setValForm({
                              id: v.id,
                              value_code: v.value_code,
                              value_name: v.value_name,
                              sequence_order: v.sequence_order,
                              is_active: Boolean(v.is_active),
                            })
                          }
                        >
                          <Pencil size={12} />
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
