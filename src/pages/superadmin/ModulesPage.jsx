import React, { useEffect, useState } from 'react';
import { Layers, Plus } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

export default function ModulesPage() {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Manage Pages Modal
  const [activeModule, setActiveModule] = useState(null);
  const [allPages, setAllPages] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [savingPages, setSavingPages] = useState(false);

  // Add Module Modal
  const [showAdd, setShowAdd] = useState(false);
  const [newMod, setNewMod] = useState({ name: '', description: '' });

  const loadModules = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/superadmin/modules');
      setModules(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  const openManagePages = async (mod) => {
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest(`/superadmin/modules/${mod.id}/pages`);
      setActiveModule(mod);
      setAllPages(res.pages || []);
      setSelectedIds(new Set(res.assignedPageIds || []));
    } catch (err) {
      setError(err.message);
    }
  };

  const togglePage = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const saveModulePages = async () => {
    setSavingPages(true);
    try {
      await apiRequest(`/superadmin/modules/${activeModule.id}/pages`, {
        method: 'PUT',
        body: JSON.stringify({ pageIds: Array.from(selectedIds) }),
      });
      setSuccess(`Pages updated for module "${activeModule.name}".`);
      setActiveModule(null);
      loadModules();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPages(false);
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/superadmin/modules', {
        method: 'POST',
        body: JSON.stringify(newMod),
      });
      setShowAdd(false);
      setNewMod({ name: '', description: '' });
      setSuccess('Module added successfully.');
      loadModules();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Modules</h1>
          <p className="page-subtitle">Manage system modules and assign pages to each module</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add Module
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
                <th>Module Name</th>
                <th>Description</th>
                <th>Assigned Pages</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="empty-state">Loading modules...</td></tr>
              ) : modules.length === 0 ? (
                <tr><td colSpan="5" className="empty-state">No modules found.</td></tr>
              ) : (
                modules.map((m, idx) => (
                  <tr key={m.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{m.name}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{m.description || '—'}</td>
                    <td><span className="badge badge-info">{m.page_count} pages</span></td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => openManagePages(m)}>
                        <Layers size={14} /> Manage Pages
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeModule && (
        <Modal
          title={`Manage Pages — ${activeModule.name}`}
          wide
          onClose={() => setActiveModule(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setActiveModule(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveModulePages} disabled={savingPages}>
                {savingPages ? 'Saving...' : 'Save Assignments'}
              </button>
            </>
          }
        >
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>Select</th>
                  <th>Main Menu</th>
                  <th>Sub Menu</th>
                  <th>Route Path</th>
                </tr>
              </thead>
              <tbody>
                {allPages.map((pg) => (
                  <tr key={pg.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(pg.id)}
                        onChange={() => togglePage(pg.id)}
                      />
                    </td>
                    <td style={{ fontWeight: 500 }}>{pg.main_menu}</td>
                    <td>{pg.sub_menu}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{pg.route_path}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}

      {showAdd && (
        <Modal
          title="Add New Module"
          onClose={() => setShowAdd(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" form="add-mod-form" type="submit">Create Module</button>
            </>
          }
        >
          <form id="add-mod-form" onSubmit={handleAddModule} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Module Name *</label>
              <input
                className="form-control"
                value={newMod.name}
                onChange={(e) => setNewMod({ ...newMod, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                value={newMod.description}
                onChange={(e) => setNewMod({ ...newMod, description: e.target.value })}
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
