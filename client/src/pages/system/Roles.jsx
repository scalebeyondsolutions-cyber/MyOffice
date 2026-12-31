import React, { useEffect, useState } from 'react';
import { Plus, Pencil, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import Modal from '../../components/Modal';

export default function Roles() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', is_active: true });

  const [manageRole, setManageRole] = useState(null);
  const [menuTree, setMenuTree] = useState([]);
  const [selectedMenuIds, setSelectedMenuIds] = useState(new Set());
  const [saving, setSaving] = useState(false);

  const { user, refreshSession } = useAuth();
  const { addToast } = useToast();

  const loadRoles = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/roles');
      setRoles(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const openAdd = () => {
    setEditingRole(null);
    setForm({ name: '', description: '', is_active: true });
    setShowForm(true);
  };

  const openEdit = (role) => {
    setEditingRole(role);
    setForm({
      name: role.name,
      description: role.description || '',
      is_active: Boolean(role.is_active),
    });
    setShowForm(true);
  };

  const saveRole = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingRole) {
        await apiFetch(`/roles/${editingRole.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        addToast('Role updated successfully', 'success');
      } else {
        await apiFetch('/roles', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        addToast('Role added successfully', 'success');
      }
      setShowForm(false);
      loadRoles();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openManage = async (role) => {
    try {
      const [menus, permIds] = await Promise.all([
        apiFetch('/menus'),
        apiFetch(`/roles/${role.id}/permissions`),
      ]);
      setMenuTree(menus);
      setSelectedMenuIds(new Set(permIds.map(Number)));
      setManageRole(role);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleMain = (main) => {
    const childIds = (main.children || []).map((c) => c.id);
    const allSelected =
      selectedMenuIds.has(main.id) && childIds.every((id) => selectedMenuIds.has(id));
    const next = new Set(selectedMenuIds);
    if (allSelected) {
      next.delete(main.id);
      childIds.forEach((id) => next.delete(id));
    } else {
      next.add(main.id);
      childIds.forEach((id) => next.add(id));
    }
    setSelectedMenuIds(next);
  };

  const toggleSub = (main, subId) => {
    const next = new Set(selectedMenuIds);
    if (next.has(subId)) {
      next.delete(subId);
      const anyChild = (main.children || []).some((c) => next.has(c.id));
      if (!anyChild) next.delete(main.id);
    } else {
      next.add(subId);
      next.add(main.id);
    }
    setSelectedMenuIds(next);
  };

  const savePermissions = async () => {
    setSaving(true);
    try {
      await apiFetch(`/roles/${manageRole.id}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ menuIds: Array.from(selectedMenuIds) }),
      });
      addToast('Role permissions updated', 'success');
      if (user && Number(user.role_id) === Number(manageRole.id)) {
        await refreshSession();
      }
      setManageRole(null);
      loadRoles();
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
          <h1 className="page-title">Roles</h1>
          <p className="page-subtitle">Manage application roles and menu access permissions</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Role
        </button>
      </div>

      <div className="card card-flush">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Role Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Manage Roles</th>
                <th>Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="empty-state">Loading roles...</td>
                </tr>
              ) : roles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">No roles found</td>
                </tr>
              ) : (
                roles.map((role) => (
                  <tr key={role.id}>
                    <td style={{ fontWeight: 600 }}>{role.name}</td>
                    <td style={{ color: '#64748b' }}>{role.description || '—'}</td>
                    <td>
                      <span className={`badge ${role.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {role.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openManage(role)}
                      >
                        <ShieldCheck size={14} /> Manage Roles ({role.permission_count || 0})
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn primary"
                        title="Edit Role"
                        onClick={() => openEdit(role)}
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
          title={editingRole ? 'Edit Role' : 'Add Role'}
          onClose={() => setShowForm(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" form="role-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Role'}
              </button>
            </>
          }
        >
          <form id="role-form" onSubmit={saveRole} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Role Name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Sales Manager"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input
                className="input"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief role description"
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

      {manageRole && (
        <Modal
          size="lg"
          title={`Manage Roles — ${manageRole.name}`}
          onClose={() => setManageRole(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setManageRole(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" disabled={saving} onClick={savePermissions}>
                {saving ? 'Saving...' : 'Save Permissions'}
              </button>
            </>
          }
        >
          <p style={{ fontSize: 13, color: '#64748b', marginBottom: 14 }}>
            Select the Main Menus and Sub Menus accessible to users with the{' '}
            <strong>{manageRole.name}</strong> role.
          </p>

          {menuTree.map((main) => {
            const childIds = (main.children || []).map((c) => c.id);
            const allChecked =
              selectedMenuIds.has(main.id) && childIds.every((id) => selectedMenuIds.has(id));
            return (
              <div key={main.id} className="perm-group">
                <div className="perm-group-header">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={() => toggleMain(main)}
                    />
                    <span>{main.name}</span>
                  </label>
                  <span style={{ fontSize: 12, color: '#64748b' }}>Main Menu</span>
                </div>
                <div className="perm-group-children">
                  {(main.children || []).map((sub) => (
                    <label key={sub.id} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={selectedMenuIds.has(sub.id)}
                        onChange={() => toggleSub(main, sub.id)}
                      />
                      <span>{sub.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </Modal>
      )}
    </div>
  );
}
