import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Pencil, Trash2 } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';
import ImageUpload from '../../components/ImageUpload';
import Modal from '../../components/Modal';

const EMPLOYMENT_TYPES = ['Full Time', 'Probation', 'Part-time', 'Intern'];
const EMPLOYMENT_STATUSES = ['Joined', 'Relieved'];

const INITIAL_FORM = {
  employee_id: '',
  name: '',
  emp_id: '',
  mobile: '',
  employee_role: '',
  designation: '',
  department: '',
  dob: '',
  address: '',
  joining_date: '',
  employment_type: 'Full Time',
  employment_status: 'Joined',
  is_reporting_manager: false,
  reporting_manager_ids: [],
  email: '',
  password: '',
  image: null,
};

export default function EmployeeForm() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [tab, setTab] = useState('details');
  const [form, setForm] = useState(INITIAL_FORM);
  const [roles, setRoles] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [reportingManagers, setReportingManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Education state
  const [education, setEducation] = useState([]);
  const [showEduModal, setShowEduModal] = useState(false);
  const [editingEdu, setEditingEdu] = useState(null);
  const [eduForm, setEduForm] = useState({
    employee_id: id || '',
    degree: '',
    completion_year: '',
    percentage: '',
    college: '',
  });

  const loadLookups = useCallback(async () => {
    try {
      const [rolesData, desigData, deptData, mgrData] = await Promise.all([
        apiFetch('/roles'),
        apiFetch('/master-data/by-code/DESIGNATION'),
        apiFetch('/master-data/by-code/DEPARTMENT'),
        apiFetch('/employees/reporting-managers'),
      ]);
      setRoles(rolesData.filter((r) => r.is_active));
      setDesignations(desigData);
      setDepartments(deptData);
      setReportingManagers(mgrData || []);
    } catch (err) {
      addToast(err.message, 'error');
    }
  }, [addToast]);

  const loadEducation = useCallback(
    async (empRecordId) => {
      try {
        const rows = await apiFetch(`/employees/${empRecordId}/education`);
        setEducation(rows);
      } catch (err) {
        addToast(err.message, 'error');
      }
    },
    [addToast]
  );

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadLookups();
      if (isEditing) {
        try {
          const emp = await apiFetch(`/employees/${id}`);
          setForm({
            employee_id: String(emp.id),
            name: emp.name || '',
            emp_id: emp.emp_id || '',
            mobile: emp.mobile || '',
            employee_role: String(emp.employee_role || ''),
            designation: emp.designation || '',
            department: emp.department || '',
            dob: emp.dob || '',
            address: emp.address || '',
            joining_date: emp.joining_date || '',
            employment_type: emp.employment_type || 'Full Time',
            employment_status: emp.employment_status || 'Joined',
            is_reporting_manager: Boolean(emp.is_reporting_manager),
            reporting_manager_ids: Array.isArray(emp.reporting_manager_ids)
              ? emp.reporting_manager_ids
              : [],
            email: emp.email || '',
            password: '',
            image: emp.image || null,
          });
          await loadEducation(emp.id);
        } catch (err) {
          addToast(err.message, 'error');
          navigate('/employee/list');
        }
      } else {
        setForm(INITIAL_FORM);
        setEducation([]);
        setTab('details');
      }
      setLoading(false);
    };
    init();
  }, [id, isEditing, loadLookups, loadEducation, addToast, navigate]);

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!isEditing && form.password.length < 8) {
      addToast('Password must be at least 8 characters', 'error');
      return;
    }
    if (isEditing && form.password && form.password.length < 8) {
      addToast('Password must be at least 8 characters', 'error');
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        await apiFetch(`/employees/${id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        addToast('Employee updated successfully', 'success');
        setForm((prev) => ({ ...prev, password: '' }));
      } else {
        const created = await apiFetch('/employees', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        addToast('Employee saved! You can now add Education details.', 'success');
        navigate(`/employee/edit/${created.id}`, { replace: true });
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openAddEdu = () => {
    setEditingEdu(null);
    setEduForm({
      employee_id: id,
      degree: '',
      completion_year: new Date().getFullYear(),
      percentage: '',
      college: '',
    });
    setShowEduModal(true);
  };

  const openEditEdu = (edu) => {
    setEditingEdu(edu);
    setEduForm({
      employee_id: id,
      degree: edu.degree,
      completion_year: edu.completion_year,
      percentage: edu.percentage,
      college: edu.college,
    });
    setShowEduModal(true);
  };

  const saveEducation = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingEdu) {
        await apiFetch(`/employees/${id}/education/${editingEdu.id}`, {
          method: 'PUT',
          body: JSON.stringify(eduForm),
        });
        addToast('Education record updated', 'success');
      } else {
        await apiFetch(`/employees/${id}/education`, {
          method: 'POST',
          body: JSON.stringify(eduForm),
        });
        addToast('Education record added', 'success');
      }
      setShowEduModal(false);
      loadEducation(id);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteEducation = async (eduId) => {
    try {
      await apiFetch(`/employees/${id}/education/${eduId}`, { method: 'DELETE' });
      addToast('Education record removed', 'success');
      loadEducation(id);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) {
    return <div className="empty-state">Loading employee form...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/employee/list')}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <h1 className="page-title">{isEditing ? 'Edit Employee' : 'Add New Employee'}</h1>
            <p className="page-subtitle">
              {isEditing
                ? `${form.name} (${form.emp_id})`
                : 'Save employee details first to unlock the Education tab'}
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'details' ? 'active' : ''}`}
            onClick={() => setTab('details')}
          >
            Details
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'education' ? 'active' : ''}`}
            disabled={!isEditing}
            title={!isEditing ? 'Save employee first to add education' : undefined}
            onClick={() => setTab('education')}
          >
            Education {isEditing && `(${education.length})`}
          </button>
        </div>

        {tab === 'details' && (
          <form onSubmit={handleSaveDetails}>
            {isEditing && (
              <input type="hidden" name="employee_id" value={form.employee_id} readOnly />
            )}

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Employee Full Name *</label>
                <input
                  name="name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Employee ID *</label>
                <input
                  name="emp_id"
                  className="input"
                  value={form.emp_id}
                  onChange={(e) => setForm({ ...form, emp_id: e.target.value })}
                  placeholder="e.g. EMP001"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mobile / Phone</label>
                <input
                  name="mobile"
                  className="input"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="e.g. 9876543210"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Application Role *</label>
                <select
                  name="employee_role"
                  className="select"
                  value={form.employee_role}
                  onChange={(e) => setForm({ ...form, employee_role: e.target.value })}
                  required
                >
                  <option value="">Select Role</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Designation</label>
                <select
                  name="designation"
                  className="select"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                >
                  <option value="">Select Designation</option>
                  {designations.map((d) => (
                    <option key={d.id} value={d.value_name}>
                      {d.value_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Department</label>
                <select
                  name="department"
                  className="select"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.value_name}>
                      {d.value_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  name="dob"
                  className="input"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Joining Date</label>
                <input
                  type="date"
                  name="joining_date"
                  className="input"
                  value={form.joining_date}
                  onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select
                  name="employment_type"
                  className="select"
                  value={form.employment_type}
                  onChange={(e) => setForm({ ...form, employment_type: e.target.value })}
                >
                  {EMPLOYMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Employment Status</label>
                <select
                  name="employment_status"
                  className="select"
                  value={form.employment_status}
                  onChange={(e) => setForm({ ...form, employment_status: e.target.value })}
                >
                  {EMPLOYMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ display: 'flex', justifyContent: 'center' }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 600,
                    cursor: 'pointer',
                    marginTop: 22,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(form.is_reporting_manager)}
                    onChange={(e) =>
                      setForm({ ...form, is_reporting_manager: e.target.checked })
                    }
                    style={{ width: 16, height: 16 }}
                  />
                  Is Reporting Manager
                </label>
              </div>

              <div className="form-group full">
                <label className="form-label">
                  Reporting Manager(s) (multiple selection)
                </label>
                {reportingManagers.filter((m) => String(m.id) !== String(id)).length === 0 ? (
                  <div style={{ fontSize: 12.5, color: '#64748b', padding: '6px 0' }}>
                    No reporting managers available yet. Mark an employee as "Is Reporting Manager" first.
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 10,
                      padding: 12,
                      border: '1px solid #e5e9f2',
                      borderRadius: 8,
                      background: '#f9fafc',
                    }}
                  >
                    {reportingManagers
                      .filter((m) => String(m.id) !== String(id))
                      .map((mgr) => {
                        const checked = (form.reporting_manager_ids || []).includes(mgr.id);
                        return (
                          <label
                            key={mgr.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '5px 10px',
                              borderRadius: 6,
                              border: `1px solid ${checked ? '#4f46e5' : '#cbd5e1'}`,
                              background: checked ? '#eef2ff' : '#ffffff',
                              fontSize: 13,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const current = form.reporting_manager_ids || [];
                                const next = e.target.checked
                                  ? [...current, mgr.id]
                                  : current.filter((mid) => mid !== mgr.id);
                                setForm({ ...form, reporting_manager_ids: next });
                              }}
                            />
                            {mgr.name} ({mgr.emp_id})
                          </label>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Login Email *</label>
                <input
                  type="email"
                  name="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="employee@company.com"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Password {isEditing ? '(optional, min 8 chars)' : '* (min 8 chars)'}
                </label>
                <input
                  type="password"
                  name="password"
                  className="input"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={isEditing ? 'Leave blank to keep current' : 'Minimum 8 characters'}
                  required={!isEditing}
                  minLength={form.password || !isEditing ? 8 : undefined}
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Residential / Mailing Address</label>
                <textarea
                  name="address"
                  className="textarea"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Enter full address"
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Employee Photo</label>
                <ImageUpload
                  value={form.image}
                  onChange={(val) => setForm({ ...form, image: val })}
                  label="Upload Photo"
                />
              </div>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate('/employee/list')}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : isEditing ? 'Update Employee' : 'Save Employee'}
              </button>
            </div>
          </form>
        )}

        {tab === 'education' && isEditing && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Education Records</h3>
              <button type="button" className="btn btn-primary btn-sm" onClick={openAddEdu}>
                <Plus size={15} /> Add Education
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Degree</th>
                    <th>Completion Year</th>
                    <th>Percentage</th>
                    <th>College / Institution</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {education.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="empty-state">
                        No education records added yet
                      </td>
                    </tr>
                  ) : (
                    education.map((edu) => (
                      <tr key={edu.id}>
                        <td style={{ fontWeight: 600 }}>{edu.degree}</td>
                        <td>{edu.completion_year}</td>
                        <td>{edu.percentage}%</td>
                        <td>{edu.college}</td>
                        <td>
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="icon-btn primary"
                              onClick={() => openEditEdu(edu)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => deleteEducation(edu.id)}
                            >
                              <Trash2 size={15} />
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
        )}
      </div>

      {showEduModal && (
        <Modal
          title={editingEdu ? 'Edit Education' : 'Add Education'}
          onClose={() => setShowEduModal(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowEduModal(false)}
              >
                Cancel
              </button>
              <button type="submit" form="edu-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Education'}
              </button>
            </>
          }
        >
          <form
            id="edu-form"
            onSubmit={saveEducation}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <input type="hidden" name="employee_id" value={eduForm.employee_id} readOnly />
            <div className="form-group">
              <label className="form-label">Degree / Qualification *</label>
              <input
                className="input"
                value={eduForm.degree}
                onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
                placeholder="e.g. B.E. Computer Science"
                required
              />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Completion Year *</label>
                <input
                  type="number"
                  className="input"
                  value={eduForm.completion_year}
                  onChange={(e) => setEduForm({ ...eduForm, completion_year: e.target.value })}
                  min="1950"
                  max="2100"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Percentage *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  className="input"
                  value={eduForm.percentage}
                  onChange={(e) => setEduForm({ ...eduForm, percentage: e.target.value })}
                  placeholder="e.g. 82.5"
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">College / Institution *</label>
              <input
                className="input"
                value={eduForm.college}
                onChange={(e) => setEduForm({ ...eduForm, college: e.target.value })}
                placeholder="e.g. Anna University"
                required
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
