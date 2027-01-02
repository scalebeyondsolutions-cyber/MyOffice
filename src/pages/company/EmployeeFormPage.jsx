import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import ImageUploader from '../../components/ImageUploader.jsx';

const EMPTY = {
  employee_id: '',
  name: '',
  emp_id: '',
  mobile: '',
  employee_role_id: '',
  designation: '',
  department: '',
  dob: '',
  address: '',
  joining_date: '',
  employment_type: 'Full Time',
  employment_status: 'Joined',
  email: '',
  password: '',
  image: null,
  is_reporting_manager: false,
  reporting_manager_ids: [],
};

export default function EmployeeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [tab, setTab] = useState('details');
  const [form, setForm] = useState(EMPTY);
  const [roles, setRoles] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [managersList, setManagersList] = useState([]);
  const [educationList, setEducationList] = useState([]);
  const [eduForm, setEduForm] = useState({ id: null, degree: '', completion_year: '', percentage: '', college: '' });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const loadEmployee = async (empId) => {
    const res = await apiRequest(`/company/employees/${empId}`);
    if (res.employee) {
      setForm({
        ...EMPTY,
        ...res.employee,
        employee_id: res.employee.id,
        password: '',
      });
    }
    setEducationList(res.education || []);
  };

  useEffect(() => {
    apiRequest('/company/roles').then((res) => setRoles(res.data || []));
    apiRequest('/company/reporting-managers').then((res) => setManagersList(res.data || [])).catch(() => {});
    apiRequest('/company/master-data-by-name/Designation/values').then((res) => setDesignations(res.data || [])).catch(() => {});
    apiRequest('/company/master-data-by-name/Department/values').then((res) => setDepartments(res.data || [])).catch(() => {});
    if (isEdit) {
      loadEmployee(id).catch((err) => setError(err.message));
    }
  }, [id, isEdit]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleManager = (mid) => {
    setForm((f) => {
      const curr = Array.isArray(f.reporting_manager_ids) ? f.reporting_manager_ids : [];
      return {
        ...f,
        reporting_manager_ids: curr.includes(mid) ? curr.filter((x) => x !== mid) : [...curr, mid],
      };
    });
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (form.password && form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSaving(true);
    try {
      if (isEdit) {
        await apiRequest(`/company/employees/${id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setSuccess('Employee details updated successfully.');
        setForm((f) => ({ ...f, password: '' }));
      } else {
        const res = await apiRequest('/company/employees', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        navigate(`/hr-payroll/employees/${res.id}/edit`, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEducation = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (eduForm.id) {
        await apiRequest(`/company/employees/education/${eduForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(eduForm),
        });
      } else {
        await apiRequest(`/company/employees/${id}/education`, {
          method: 'POST',
          body: JSON.stringify(eduForm),
        });
      }
      setEduForm({ id: null, degree: '', completion_year: '', percentage: '', college: '' });
      await loadEmployee(id);
      setSuccess('Education record saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteEducation = async (eduId) => {
    try {
      await apiRequest(`/company/employees/education/${eduId}`, { method: 'DELETE' });
      await loadEmployee(id);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEdit ? `Edit Employee — ${form.name || ''}` : 'Add New Employee'}</h1>
          <p className="page-subtitle">Employee profile details and education qualifications</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/hr-payroll/employees')}>
          <ArrowLeft size={15} /> Back to Employees
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tabs">
        <button className={`tab-btn ${tab === 'details' ? 'active' : ''}`} onClick={() => setTab('details')}>
          Details
        </button>
        <button
          className={`tab-btn ${tab === 'education' ? 'active' : ''}`}
          disabled={!isEdit}
          title={!isEdit ? 'Save employee details first to add education' : ''}
          onClick={() => setTab('education')}
        >
          Education {!isEdit && '(Save first)'}
        </button>
      </div>

      {tab === 'details' ? (
        <form onSubmit={handleSaveDetails} className="card">
          <div className="card-body">
            <input type="hidden" name="employee_id" value={form.employee_id || ''} />

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Full Name (name) *</label>
                <input className="form-control" value={form.name} onChange={(e) => update('name', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Employee ID (emp_id) *</label>
                <input className="form-control" value={form.emp_id} onChange={(e) => update('emp_id', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Mobile (mobile)</label>
                <input className="form-control" value={form.mobile || ''} onChange={(e) => update('mobile', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Employee Role (employee_role)</label>
                <select className="form-control" value={form.employee_role_id || ''} onChange={(e) => update('employee_role_id', e.target.value)}>
                  <option value="">— Select Role —</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Designation (designation)</label>
                <select
                  className="form-control"
                  value={form.designation || ''}
                  onChange={(e) => update('designation', e.target.value)}
                >
                  <option value="">— Select Designation —</option>
                  {designations.map((d) => (
                    <option key={d.id} value={d.value_name}>{d.value_name}</option>
                  ))}
                  {form.designation && !designations.some((d) => d.value_name === form.designation) && (
                    <option value={form.designation}>{form.designation}</option>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department (department)</label>
                <select
                  className="form-control"
                  value={form.department || ''}
                  onChange={(e) => update('department', e.target.value)}
                >
                  <option value="">— Select Department —</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.value_name}>{d.value_name}</option>
                  ))}
                  {form.department && !departments.some((d) => d.value_name === form.department) && (
                    <option value={form.department}>{form.department}</option>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth (dob)</label>
                <input type="date" className="form-control" value={form.dob || ''} onChange={(e) => update('dob', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Joining Date (joining_date)</label>
                <input type="date" className="form-control" value={form.joining_date || ''} onChange={(e) => update('joining_date', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type (employment_type)</label>
                <select className="form-control" value={form.employment_type || 'Full Time'} onChange={(e) => update('employment_type', e.target.value)}>
                  <option value="Full Time">Full Time</option>
                  <option value="Probation">Probation</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Intern">Intern</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Employment Status (employment_status)</label>
                <select className="form-control" value={form.employment_status || 'Joined'} onChange={(e) => update('employment_status', e.target.value)}>
                  <option value="Joined">Joined</option>
                  <option value="Relieved">Relieved</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Login Email (email) *</label>
                <input type="email" className="form-control" value={form.email} onChange={(e) => update('email', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Password (min 8 chars)</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder={isEdit ? 'Leave blank to keep existing password' : 'Minimum 8 characters'}
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                />
              </div>
              <div className="form-group full">
                <label className="form-label">Address (address)</label>
                <textarea className="form-control" value={form.address || ''} onChange={(e) => update('address', e.target.value)} />
              </div>
              <div className="form-group full">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={Boolean(form.is_reporting_manager)}
                    onChange={(e) => update('is_reporting_manager', e.target.checked)}
                  />
                  <span style={{ fontWeight: 600 }}>Is Reporting Manager</span>
                </label>
              </div>
              <div className="form-group full">
                <label className="form-label">Reporting Manager (Multiple Selection)</label>
                {managersList.filter((m) => String(m.id) !== String(id)).length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '8px 0' }}>
                    No reporting managers available yet. Check &quot;Is Reporting Manager&quot; on an employee first.
                  </div>
                ) : (
                  <div className="modules-grid">
                    {managersList
                      .filter((m) => String(m.id) !== String(id))
                      .map((m) => (
                        <label className="checkbox-row" key={m.id}>
                          <input
                            type="checkbox"
                            checked={(form.reporting_manager_ids || []).includes(m.id)}
                            onChange={() => toggleManager(m.id)}
                          />
                          <span>
                            {m.name} {m.emp_id ? `(${m.emp_id})` : ''}
                          </span>
                        </label>
                      ))}
                  </div>
                )}
              </div>
              <div className="form-group full">
                <ImageUploader label="Employee Photo (image — JPG, PNG, WebP, max 5MB)" value={form.image} onChange={(v) => update('image', v)} maxMb={5} />
              </div>
            </div>

            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/hr-payroll/employees')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} /> {saving ? 'Saving...' : isEdit ? 'Update Employee' : 'Save Employee'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="card">
          <div className="card-body">
            <form
              onSubmit={handleSaveEducation}
              style={{
                display: 'grid',
                gridTemplateColumns: '1.3fr 0.7fr 0.7fr 1.5fr auto',
                gap: 12,
                alignItems: 'end',
                marginBottom: 20,
                paddingBottom: 18,
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div className="form-group">
                <label className="form-label">Degree *</label>
                <input className="form-control" value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Completion Year</label>
                <input className="form-control" placeholder="2022" value={eduForm.completion_year} onChange={(e) => setEduForm({ ...eduForm, completion_year: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Percentage</label>
                <input className="form-control" placeholder="85%" value={eduForm.percentage} onChange={(e) => setEduForm({ ...eduForm, percentage: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">College / Institution</label>
                <input className="form-control" value={eduForm.college} onChange={(e) => setEduForm({ ...eduForm, college: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> {eduForm.id ? 'Update' : 'Add'}
              </button>
            </form>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Degree</th>
                    <th>Completion Year</th>
                    <th>Percentage</th>
                    <th>College</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {educationList.length === 0 ? (
                    <tr><td colSpan="5" className="empty-state">No education records added yet.</td></tr>
                  ) : (
                    educationList.map((edu) => (
                      <tr key={edu.id}>
                        <td style={{ fontWeight: 600 }}>{edu.degree}</td>
                        <td>{edu.completion_year || '—'}</td>
                        <td>{edu.percentage || '—'}</td>
                        <td>{edu.college || '—'}</td>
                        <td>
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                setEduForm({
                                  id: edu.id,
                                  degree: edu.degree,
                                  completion_year: edu.completion_year || '',
                                  percentage: edu.percentage || '',
                                  college: edu.college || '',
                                })
                              }
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteEducation(edu.id)}
                            >
                              <Trash2 size={12} />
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
        </div>
      )}
    </div>
  );
}
