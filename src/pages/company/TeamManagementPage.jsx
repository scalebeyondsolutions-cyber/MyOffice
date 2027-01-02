import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

export default function TeamManagementPage() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add / Edit Team modal
  const [teamModal, setTeamModal] = useState(null);

  // Manage People modal
  const [activeTeam, setActiveTeam] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [savingMembers, setSavingMembers] = useState(false);

  const loadTeams = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/company/teams');
      setTeams(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeams();
  }, []);

  const saveTeam = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (teamModal.id) {
        await apiRequest(`/company/teams/${teamModal.id}`, {
          method: 'PUT',
          body: JSON.stringify(teamModal),
        });
        setSuccess('Team updated successfully.');
      } else {
        await apiRequest('/company/teams', {
          method: 'POST',
          body: JSON.stringify(teamModal),
        });
        setSuccess('Team created and group chat initialized in Messages.');
      }
      setTeamModal(null);
      loadTeams();
    } catch (err) {
      setError(err.message);
    }
  };

  const openManagePeople = async (team) => {
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest(`/company/teams/${team.id}/members`);
      setActiveTeam(team);
      setEmployees(res.employees || []);
      setSelectedIds(new Set(res.assignedEmployeeIds || []));
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleEmployee = (eid) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(eid)) next.delete(eid);
      else next.add(eid);
      return next;
    });
  };

  const saveMembers = async () => {
    setSavingMembers(true);
    try {
      await apiRequest(`/company/teams/${activeTeam.id}/members`, {
        method: 'PUT',
        body: JSON.stringify({ employeeIds: Array.from(selectedIds) }),
      });
      setSuccess(`Team members & group chat updated for "${activeTeam.name}".`);
      setActiveTeam(null);
      loadTeams();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingMembers(false);
    }
  };

  const deleteTeam = async (team) => {
    if (!window.confirm(`Delete team "${team.name}" and its group chat? This cannot be undone.`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest(`/company/teams/${team.id}`, { method: 'DELETE' });
      setSuccess(res.message || 'Team deleted.');
      loadTeams();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Management</h1>
          <p className="page-subtitle">Create teams, manage members, and auto-create team group chats</p>
        </div>
        <button className="btn btn-primary" onClick={() => setTeamModal({ name: '', description: '', is_active: true })}>
          <Plus size={16} /> Add Team
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Team Name</th>
                <th>Members</th>
                <th>Manage People</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="empty-state">Loading teams...</td></tr>
              ) : teams.length === 0 ? (
                <tr><td colSpan="4" className="empty-state">No teams created yet.</td></tr>
              ) : (
                teams.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 600 }}>{t.name}</td>
                    <td><span className="badge badge-info">{t.member_count} people</span></td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => openManagePeople(t)}>
                        <Users size={13} /> Manage People
                      </button>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setTeamModal({ id: t.id, name: t.name, description: t.description || '', is_active: Boolean(t.is_active) })}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => deleteTeam(t)}
                        >
                          <Trash2 size={13} /> Delete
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

      {teamModal && (
        <Modal
          title={teamModal.id ? 'Edit Team' : 'Add Team'}
          onClose={() => setTeamModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setTeamModal(null)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="team-form">Save Team</button>
            </>
          }
        >
          <form id="team-form" onSubmit={saveTeam} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Team Name *</label>
              <input className="form-control" value={teamModal.name} onChange={(e) => setTeamModal({ ...teamModal, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={teamModal.description} onChange={(e) => setTeamModal({ ...teamModal, description: e.target.value })} />
            </div>
            <label className="checkbox-row">
              <input type="checkbox" checked={teamModal.is_active} onChange={(e) => setTeamModal({ ...teamModal, is_active: e.target.checked })} />
              <span>Is Active</span>
            </label>
          </form>
        </Modal>
      )}

      {activeTeam && (
        <Modal
          title={`Manage People — ${activeTeam.name}`}
          wide
          onClose={() => setActiveTeam(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setActiveTeam(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveMembers} disabled={savingMembers}>
                {savingMembers ? 'Saving...' : 'Save People'}
              </button>
            </>
          }
        >
          {employees.length === 0 ? (
            <div className="empty-state">No employees found.</div>
          ) : (
            <div className="modules-grid">
              {employees.map((emp) => (
                <label className="checkbox-row" key={emp.id}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(emp.id)}
                    onChange={() => toggleEmployee(emp.id)}
                  />
                  <span>
                    <strong>{emp.name}</strong> ({emp.emp_id})
                    {emp.designation ? ` — ${emp.designation}` : ''}
                  </span>
                </label>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
