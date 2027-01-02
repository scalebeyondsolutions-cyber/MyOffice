import React, { useEffect, useState } from 'react';
import { Bell, Check, Megaphone } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';

export default function NotificationsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAnnounce, setShowAnnounce] = useState(false);
  const [form, setForm] = useState({ title: '', message: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/company/notifications');
      setRows(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const markRead = async (id) => {
    try {
      await apiRequest(`/company/notifications/${id}/read`, { method: 'PUT' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const sendAnnouncement = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest('/company/notifications/announce', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowAnnounce(false);
      setForm({ title: '', message: '' });
      setSuccess(res.message);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Announcements, task updates, and attendance approval alerts</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAnnounce(true)}>
          <Megaphone size={15} /> New Announcement
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="empty-state">Loading notifications...</div>
          ) : rows.length === 0 ? (
            <div className="empty-state">No notifications yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {rows.map((n) => (
                <div
                  key={n.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: n.is_read ? '#fff' : '#eff6ff',
                  }}
                >
                  <div style={{ display: 'flex', gap: 10 }}>
                    <Bell size={18} style={{ color: n.is_read ? '#94a3b8' : '#2563eb', marginTop: 2, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{n.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{n.message}</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                        {n.type} • {String(n.created_at || '').slice(0, 16).replace('T', ' ')}
                      </div>
                    </div>
                  </div>
                  {!n.is_read && (
                    <button className="btn btn-secondary btn-sm" onClick={() => markRead(n.id)}>
                      <Check size={13} /> Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAnnounce && (
        <Modal
          title="Broadcast Company Announcement"
          onClose={() => setShowAnnounce(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowAnnounce(false)}>Cancel</button>
              <button className="btn btn-primary" type="submit" form="announce-form">Send Announcement</button>
            </>
          }
        >
          <form id="announce-form" onSubmit={sendAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-control" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Message *</label>
              <textarea className="form-control" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
