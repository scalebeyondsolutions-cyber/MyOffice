import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import ImageUploader from '../../components/ImageUploader.jsx';

const EMPTY = {
  code: '',
  name: '',
  organization_id: '',
  address_line_1: '',
  address_line_2: '',
  location: '',
  country: '',
  state: '',
  district: '',
  pincode: '',
  mobile_no: '',
  email_id: '',
  contact_person: '',
  contact_no: '',
  gst: '',
  pan: '',
  msme: '',
  license_valid_from: '',
  license_valid_to: '',
  module_ids: [],
  logo: null,
  is_active: true,
};

export default function CompanyFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [orgs, setOrgs] = useState([]);
  const [modules, setModules] = useState([]);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest('/superadmin/organizations/all').then((res) => setOrgs(res.data || []));
    apiRequest('/superadmin/modules').then((res) => setModules(res.data || []));
    if (isEdit) {
      apiRequest(`/superadmin/companies/${id}`)
        .then((res) => setForm({ ...EMPTY, ...res, is_active: Boolean(res.is_active) }))
        .catch((err) => setError(err.message));
    }
  }, [id, isEdit]);

  const update = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const toggleModule = (mid) => {
    setForm((f) => {
      const exists = f.module_ids.includes(mid);
      return {
        ...f,
        module_ids: exists ? f.module_ids.filter((x) => x !== mid) : [...f.module_ids, mid],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSaving(true);
    try {
      if (isEdit) {
        await apiRequest(`/superadmin/companies/${id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        navigate('/superadmin/companies');
      } else {
        const res = await apiRequest('/superadmin/companies', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setInfo(res.message);
        setTimeout(() => navigate('/superadmin/companies'), 1800);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Company' : 'Add Company'}</h1>
          <p className="page-subtitle">
            Creating a company auto-generates login <strong>admin.{'{code}'}</strong> (password: <strong>admin@123</strong>) and the Administrator role.
          </p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/superadmin/companies')}>
          <ArrowLeft size={15} /> Back to List
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {info && <div className="alert alert-success">{info}</div>}

      <form onSubmit={handleSubmit} className="card">
        <div className="card-body">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Code *</label>
              <input className="form-control" value={form.code} onChange={(e) => update('code', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-control" value={form.name} onChange={(e) => update('name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Organization *</label>
              <select
                className="form-control"
                value={form.organization_id}
                onChange={(e) => update('organization_id', e.target.value)}
                required
              >
                <option value="">— Select Organization —</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Address Line 1</label>
              <input className="form-control" value={form.address_line_1} onChange={(e) => update('address_line_1', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Address Line 2</label>
              <input className="form-control" value={form.address_line_2} onChange={(e) => update('address_line_2', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input className="form-control" value={form.location} onChange={(e) => update('location', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Country</label>
              <input className="form-control" value={form.country} onChange={(e) => update('country', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">State</label>
              <input className="form-control" value={form.state} onChange={(e) => update('state', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">District</label>
              <input className="form-control" value={form.district} onChange={(e) => update('district', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">PinCode</label>
              <input className="form-control" value={form.pincode} onChange={(e) => update('pincode', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Mobile No</label>
              <input className="form-control" value={form.mobile_no} onChange={(e) => update('mobile_no', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Email Id</label>
              <input type="email" className="form-control" value={form.email_id} onChange={(e) => update('email_id', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Contact Person</label>
              <input className="form-control" value={form.contact_person} onChange={(e) => update('contact_person', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Contact No</label>
              <input className="form-control" value={form.contact_no} onChange={(e) => update('contact_no', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">GST</label>
              <input className="form-control" value={form.gst} onChange={(e) => update('gst', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">PAN</label>
              <input className="form-control" value={form.pan} onChange={(e) => update('pan', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">MSME</label>
              <input className="form-control" value={form.msme} onChange={(e) => update('msme', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">License Valid From</label>
              <input type="date" className="form-control" value={form.license_valid_from || ''} onChange={(e) => update('license_valid_from', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">License Valid To</label>
              <input type="date" className="form-control" value={form.license_valid_to || ''} onChange={(e) => update('license_valid_to', e.target.value)} />
            </div>

            <div className="form-group full">
              <label className="form-label">Modules (pages from selected modules are assigned to Administrator role)</label>
              <div className="modules-grid">
                {modules.map((m) => (
                  <label className="checkbox-row" key={m.id}>
                    <input
                      type="checkbox"
                      checked={form.module_ids.includes(m.id)}
                      onChange={() => toggleModule(m.id)}
                    />
                    <span>{m.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group full">
              <ImageUploader label="Logo - File Upload" value={form.logo} onChange={(v) => update('logo', v)} />
            </div>

            <div className="form-group full">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_active)}
                  onChange={(e) => update('is_active', e.target.checked)}
                />
                <span style={{ fontWeight: 600 }}>Is Active</span>
              </label>
            </div>
          </div>

          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/superadmin/companies')}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : isEdit ? 'Update Company' : 'Save Company'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
