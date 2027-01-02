import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

export default function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add / Edit Role Modal
  const [roleModal, setRoleModal] = useState(null); // null or { id?, name, description, is_active }

  // Manage Role Pages Modal
  const [activeRole, setActiveRole] = useState(null);
  const [companyPages, setCompanyPages] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [landingPageId, setLandingPageId] = useState('');
  const [savingPages, setSavingPages] = useState(false);

  const loadRoles = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/company/roles');
      setRoles(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const saveRole = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (roleModal.id) {
        await apiRequest(`/company/roles/${roleModal.id}`, {
          method: 'PUT',
          body: JSON.stringify(roleModal),
        });
        setSuccess('Role updated successfully.');
      } else {
        await apiRequest('/company/roles', {
          method: 'POST',
          body: JSON.stringify(roleModal),
        });
        setSuccess('Role created successfully.');
      }
      setRoleModal(null);
      loadRoles();
    } catch (err) {
      setError(err.message);
    }
  };

  const openManageRoles = async (role) => {
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest(`/company/roles/${role.id}/pages`);
      setActiveRole(role);
      setCompanyPages(res.pages || []);
      setSelectedIds(new Set(res.assignedPageIds || []));
      setLandingPageId(res.landingPageId ? String(res.landingPageId) : '');
    } catch (err) {
      setError(err.message);
    }
  };

  const groupedPages = useMemo(() => {
    const map = new Map();
    for (const p of companyPages) {
      if (!map.has(p.main_menu)) map.set(p.main_menu, []);
      map.get(p.main_menu).push(p);
    }
    return Array.from(map.entries());
  }, [companyPages]);

  const togglePage = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleGroup = (items) => {
    const allChecked = items.every((p) => selectedIds.has(p.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const p of items) {
        if (allChecked) next.delete(p.id);
        else next.add(p.id);
      }
      return next;
    });
  };

  const saveRolePages = async () => {
    setSavingPages(true);
    try {
      await apiRequest(`/company/roles/${activeRole.id}/pages`, {
        method: 'PUT',
        body: JSON.stringify({
          pageIds: Array.from(selectedIds),
          landingPageId: landingPageId ? Number(landingPageId) : null,
        }),
      });
      setSuccess(`Permissions updated for role "${activeRole.name}".`);
      setActiveRole(null);
      loadRoles();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPages(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Roles</h1>
          <p className="page-subtitle">Define company roles and assign page access by menu</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setRoleModal({ name: '', description: '', is_active: true })}
        >
          <Plus size={16} /> Add Role
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Role Name</th>
                <th>Landing Page</th>
                <th>Assigned Pages</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="empty-state">Loading roles...</td></tr>
              ) : roles.length === 0 ? (
                <tr><td colSpan="5" className="empty-state">No roles found.</td></tr>
              ) : (
                roles.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <td>{r.landing_page_name || 'Dashboard (Default)'}</td>
                    <td><span className="badge badge-info">{r.page_count} pages</span></td>
                    <td>
                      <span className={`badge ${r.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {r.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn btn-primary btn-sm" onClick={() => openManageRoles(r)}>
                          <ShieldCheck size={13} /> Manage Roles
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setRoleModal({ id: r.id, name: r.name, description: r.description || '', is_active: Boolean(r.is_active) })}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {roleModal && (
        <Modal
          title={roleModal.id ? 'Edit Role' : 'Add Role'}
          onClose={() => setRoleModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setRoleModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="role-form">Save Role</button>
            </>
          }
        >
          <form id="role-form" onSubmit={saveRole} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Role Name *</label>
              <input
                className="form-control"
                value={roleModal.name}
                onChange={(e) => setRoleModal({ ...roleModal, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                value={roleModal.description}
                onChange={(e) => setRoleModal({ ...roleModal, description: e.target.value })}
              />
            </div>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={roleModal.is_active}
                onChange={(e) => setRoleModal({ ...roleModal, is_active: e.target.checked })}
              />
              <span>Is Active</span>
            </label>
          </form>
        </Modal>
      )}

      {activeRole && (
        <Modal
          title={`Manage Roles — ${activeRole.name}`}
          wide
          onClose={() => setActiveRole(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setActiveRole(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveRolePages} disabled={savingPages}>
                {savingPages ? 'Saving...' : 'Save Permissions'}
              </button>
            </>
          }
        >
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Landing Page (where this role lands on Login &amp; Home click)</label>
            <select
              className="form-control"
              value={landingPageId}
              onChange={(e) => setLandingPageId(e.target.value)}
            >
              <option value="">Dashboard (Default)</option>
              {companyPages
                .filter((p) => p.main_menu !== 'Mobile App' && selectedIds.has(p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.main_menu} → {p.sub_menu}
                  </option>
                ))}
            </select>
          </div>
          {groupedPages.length === 0 ? (
            <div className="empty-state">No module pages are assigned to this company yet.</div>
          ) : (
            groupedPages.map(([mainMenu, items]) => {
              const allChecked = items.every((p) => selectedIds.has(p.id));
              return (
                <div className="group-box" key={mainMenu}>
                  <div className="group-box-header">
                    <span>{mainMenu}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleGroup(items)}
                    >
                      {allChecked ? 'Unselect All' : 'Select All'}
                    </button>
                  </div>
                  <div className="group-box-body">
                    {items.map((pg) => (
                      <label className="checkbox-row" key={pg.id}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(pg.id)}
                          onChange={() => togglePage(pg.id)}
                        />
                        <span>{pg.sub_menu}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </Modal>
      )}
    </div>
  );
}
