import React, { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '../../api';
import { useToast } from '../../components/Toast';

export default function Notifications() {
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/notifications');
      setItems(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'PATCH' });
      addToast('All notifications marked as read', 'success');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            {unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'You are all caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={markAllRead}>
            <CheckCheck size={15} /> Mark All Read
          </button>
        )}
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state">Loading notifications...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">No notifications yet</div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                padding: '14px 12px',
                borderBottom: '1px solid #f1f5f9',
                background: n.is_read ? '#ffffff' : '#eef2ff',
                cursor: n.is_read ? 'default' : 'pointer',
                borderRadius: 8,
                marginBottom: 4,
              }}
            >
              <Bell size={18} color={n.is_read ? '#94a3b8' : '#4f46e5'} style={{ marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{n.title}</div>
                <div style={{ fontSize: 13, color: '#475569', marginTop: 2 }}>{n.message}</div>
                <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>{n.created_at}</div>
              </div>
              {!n.is_read && <span className="badge badge-info">New</span>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
