import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { apiFetch } from '../../api';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../components/Toast';
import ImageUpload from '../../components/ImageUpload';

export default function AppSettings() {
  const [tab, setTab] = useState('details');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    company_name: 'MyOffice',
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

  const { setSettings } = useSettings();
  const { addToast } = useToast();

  useEffect(() => {
    apiFetch('/app-settings')
      .then((data) => {
        setForm({
          company_name: data.company_name || 'MyOffice',
          description: data.description || '',
          address: data.address || '',
          city: data.city || '',
          pincode: data.pincode || '',
          gst_no: data.gst_no || '',
          msme_no: data.msme_no || '',
          logo: data.logo || null,
          email_id: data.email_id || '',
          email_password: data.email_password || '',
          whatsapp_config_url: data.whatsapp_config_url || '',
          instagram_url: data.instagram_url || '',
        });
      })
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [addToast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiFetch('/app-settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setSettings({
        company_name: updated.company_name,
        description: updated.description,
        logo: updated.logo,
      });
      document.title = updated.company_name;
      addToast('App settings saved successfully', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="empty-state">Loading settings...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">App Settings</h1>
          <p className="page-subtitle">Configure company branding and integration settings</p>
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
            className={`tab-btn ${tab === 'configuration' ? 'active' : ''}`}
            onClick={() => setTab('configuration')}
          >
            Configuration
          </button>
        </div>

        <form onSubmit={handleSave}>
          {tab === 'details' && (
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Company Name *</label>
                <input
                  className="input"
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  className="input"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Address</label>
                <textarea
                  className="textarea"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">City</label>
                <input
                  className="input"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Pincode</label>
                <input
                  className="input"
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">GST No</label>
                <input
                  className="input"
                  value={form.gst_no}
                  onChange={(e) => setForm({ ...form, gst_no: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">MSME NO</label>
                <input
                  className="input"
                  value={form.msme_no}
                  onChange={(e) => setForm({ ...form, msme_no: e.target.value })}
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Logo — File Upload</label>
                <ImageUpload
                  value={form.logo}
                  onChange={(val) => setForm({ ...form, logo: val })}
                  label="Upload Logo"
                />
              </div>
            </div>
          )}

          {tab === 'configuration' && (
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Email ID</label>
                <input
                  type="email"
                  className="input"
                  value={form.email_id}
                  onChange={(e) => setForm({ ...form, email_id: e.target.value })}
                  placeholder="company@example.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Password</label>
                <input
                  type="password"
                  className="input"
                  value={form.email_password}
                  onChange={(e) => setForm({ ...form, email_password: e.target.value })}
                  placeholder="App password or SMTP password"
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Whatsapp Config URL</label>
                <input
                  type="url"
                  className="input"
                  value={form.whatsapp_config_url}
                  onChange={(e) => setForm({ ...form, whatsapp_config_url: e.target.value })}
                  placeholder="https://api.whatsapp.com/..."
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Instagram URL</label>
                <input
                  type="url"
                  className="input"
                  value={form.instagram_url}
                  onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
                  placeholder="https://instagram.com/..."
                />
              </div>
            </div>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
