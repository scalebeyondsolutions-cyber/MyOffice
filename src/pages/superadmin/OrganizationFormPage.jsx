import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import ImageUploader from '../../components/ImageUploader.jsx';

const EMPTY = {
  code: '',
  name: '',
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
  module_ids: [],
  logo: null,
  is_active: true,
};

export default function OrganizationFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [modules, setModules] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest('/superadmin/modules').then((res) => setModules(res.data || []));
    if (isEdit) {
      apiRequest(`/superadmin/organizations/${id}`)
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
    setSaving(true);
    try {
      if (isEdit) {
        await apiRequest(`/superadmin/organizations/${id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiRequest('/superadmin/organizations', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      navigate('/superadmin/organizations');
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
          <h1 className="page-title">{isEdit ? 'Edit Organization' : 'Add Organization'}</h1>
          <p className="page-subtitle">Enter complete organization profile details</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/superadmin/organizations')}>
          <ArrowLeft size={15} /> Back to List
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="card">
        <div className="card-body">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Code *</label>
              <input className="form-control" value={form.code} onChange={(e) => update('code', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Org Name *</label>
              <input className="form-control" value={form.name} onChange={(e) => update('name', e.target.value)} required />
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

            <div className="form-group full">
              <label className="form-label">Modules</label>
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
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/superadmin/organizations')}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : isEdit ? 'Update Organization' : 'Save Organization'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
