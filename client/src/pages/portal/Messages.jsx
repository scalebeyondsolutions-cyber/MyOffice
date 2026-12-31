import React, { useEffect, useState, useCallback } from 'react';
import { Send } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';

export default function Messages() {
  const { addToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', body: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/messages');
      setMessages(res || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePost = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/messages', {
        method: 'POST',
        body: JSON.stringify({ ...form, is_announcement: 1 }),
      });
      addToast('Announcement posted and notifications sent to all staff', 'success');
      setForm({ title: '', body: '' });
      load();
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
          <h1 className="page-title">Messages & Announcements</h1>
          <p className="page-subtitle">Post company-wide announcements and view messages</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Post Announcement</h3>
        <form onSubmit={handlePost} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            className="input"
            placeholder="Announcement title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <textarea
            className="textarea"
            placeholder="Write your announcement message..."
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Send size={15} /> {saving ? 'Posting...' : 'Post Announcement'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>All Messages</h3>
        {loading ? (
          <div className="empty-state">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="empty-state">No announcements yet</div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              style={{
                padding: '14px 0',
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{m.title}</div>
                <span style={{ fontSize: 12, color: '#64748b' }}>{m.created_at}</span>
              </div>
              <div style={{ fontSize: 13.5, color: '#334155', marginTop: 4 }}>{m.body}</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 6 }}>
                Posted by {m.sender_name} ({m.sender_role})
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
