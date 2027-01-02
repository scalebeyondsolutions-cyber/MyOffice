import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import ImageUploader from '../../components/ImageUploader.jsx';

export default function AppSettingsPage() {
  const { refreshSettings } = useAuth();
  const [tab, setTab] = useState('details');
  const [form, setForm] = useState({
    company_name: '',
    description: '',
    address: '',
    city: '',
    pincode: '',
    gst_no: '',
    msme_no: '',
    logo: null,
    email_id: '',
    email_password: '',
    whatsapp_config_url: '',
    instagram_url: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    apiRequest('/company/app-settings')
      .then((res) => {
        if (res.data) setForm((prev) => ({ ...prev, ...res.data }));
      })
      .catch((err) => setError(err.message));
  }, []);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await apiRequest('/company/app-settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      refreshSettings({ company_name: form.company_name, logo: form.logo });
      setSuccess('App settings saved successfully. Navbar updated.');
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
          <h1 className="page-title">App Settings</h1>
          <p className="page-subtitle">Configure company branding (shown in navbar) and external integrations</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tabs">
        <button className={`tab-btn ${tab === 'details' ? 'active' : ''}`} onClick={() => setTab('details')}>
          Details
        </button>
        <button className={`tab-btn ${tab === 'configuration' ? 'active' : ''}`} onClick={() => setTab('configuration')}>
          Configuration
        </button>
      </div>

      <form onSubmit={handleSave} className="card">
        <div className="card-body">
          {tab === 'details' ? (
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input className="form-control" value={form.company_name || ''} onChange={(e) => update('company_name', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-control" value={form.city || ''} onChange={(e) => update('city', e.target.value)} />
              </div>
              <div className="form-group full">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={form.description || ''} onChange={(e) => update('description', e.target.value)} />
              </div>
              <div className="form-group full">
                <label className="form-label">Address</label>
                <textarea className="form-control" value={form.address || ''} onChange={(e) => update('address', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Pincode</label>
                <input className="form-control" value={form.pincode || ''} onChange={(e) => update('pincode', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">GST No</label>
                <input className="form-control" value={form.gst_no || ''} onChange={(e) => update('gst_no', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">MSME No</label>
                <input className="form-control" value={form.msme_no || ''} onChange={(e) => update('msme_no', e.target.value)} />
              </div>
              <div className="form-group full">
                <ImageUploader label="Logo - File Upload" value={form.logo} onChange={(v) => update('logo', v)} />
              </div>
            </div>
          ) : (
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Email ID</label>
                <input type="email" className="form-control" value={form.email_id || ''} onChange={(e) => update('email_id', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Password</label>
                <input type="password" className="form-control" value={form.email_password || ''} onChange={(e) => update('email_password', e.target.value)} />
              </div>
              <div className="form-group full">
                <label className="form-label">WhatsApp Config URL</label>
                <input className="form-control" placeholder="https://..." value={form.whatsapp_config_url || ''} onChange={(e) => update('whatsapp_config_url', e.target.value)} />
              </div>
              <div className="form-group full">
                <label className="form-label">Instagram URL</label>
                <input className="form-control" placeholder="https://instagram.com/..." value={form.instagram_url || ''} onChange={(e) => update('instagram_url', e.target.value)} />
              </div>
            </div>
          )}

          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
