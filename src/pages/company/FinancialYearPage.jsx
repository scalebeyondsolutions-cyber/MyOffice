import React, { useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

export default function FinancialYearPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/company/financial-years');
      setRows(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const saveYear = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await apiRequest(`/company/financial-years/${modal.id}`, {
          method: 'PUT',
          body: JSON.stringify(modal),
        });
      } else {
        await apiRequest('/company/financial-years', {
          method: 'POST',
          body: JSON.stringify(modal),
        });
      }
      setModal(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Financial Year</h1>
          <p className="page-subtitle">Manage accounting financial years</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setModal({ code: '', year_label: '', start_date: '', end_date: '', is_active: true })}
        >
          <Plus size={16} /> Add Financial Year
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Year</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="empty-state">Loading financial years...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan="5" className="empty-state">No financial years found.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600 }}>{r.code}</td>
                    <td>{r.year_label}</td>
                    <td>{r.start_date}</td>
                    <td>{r.end_date}</td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setModal({
                            id: r.id,
                            code: r.code,
                            year_label: r.year_label,
                            start_date: r.start_date,
                            end_date: r.end_date,
                            is_active: Boolean(r.is_active),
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
      </div>

      {modal && (
        <Modal
          title={modal.id ? 'Edit Financial Year' : 'Add Financial Year'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="fy-form">Save</button>
            </>
          }
        >
          <form id="fy-form" onSubmit={saveYear} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Code *</label>
              <input className="form-control" placeholder="FY26-27" value={modal.code} onChange={(e) => setModal({ ...modal, code: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Year *</label>
              <input className="form-control" placeholder="2026-2027" value={modal.year_label} onChange={(e) => setModal({ ...modal, year_label: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input type="date" className="form-control" value={modal.start_date} onChange={(e) => setModal({ ...modal, start_date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">End Date *</label>
              <input type="date" className="form-control" value={modal.end_date} onChange={(e) => setModal({ ...modal, end_date: e.target.value })} required />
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
