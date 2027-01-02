import React, { useEffect, useState } from 'react';
import { MessageSquarePlus, Send, Users } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Modal from '../../components/Modal.jsx';

export default function MessagesPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [showAddChat, setShowAddChat] = useState(false);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const loadThreads = async () => {
    try {
      const res = await apiRequest('/company/chat/threads');
      setThreads(res.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadMessages = async (threadId) => {
    try {
      const res = await apiRequest(`/company/chat/threads/${threadId}/messages`);
      setMessages(res.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadThreads();
  }, []);

  useEffect(() => {
    if (activeThread) loadMessages(activeThread.id);
  }, [activeThread]);

  const openAddChat = async () => {
    try {
      const res = await apiRequest('/company/chat/users');
      setUsers(res.data || []);
      setShowAddChat(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const startChat = async (recipientUserId) => {
    try {
      const res = await apiRequest('/company/chat/threads', {
        method: 'POST',
        body: JSON.stringify({ recipient_user_id: recipientUserId }),
      });
      setShowAddChat(false);
      await loadThreads();
      const updated = await apiRequest('/company/chat/threads');
      const found = (updated.data || []).find((t) => t.id === res.id);
      if (found) setActiveThread(found);
    } catch (err) {
      setError(err.message);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeThread) return;
    try {
      await apiRequest(`/company/chat/threads/${activeThread.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: draft }),
      });
      setDraft('');
      loadMessages(activeThread.id);
      loadThreads();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Messages</h1>
          <p className="page-subtitle">Team group chats and direct conversations</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ display: 'grid', gridTemplateColumns: '290px 1fr', height: 'calc(100vh - 200px)', minHeight: 480 }}>
        {/* Left Thread List */}
        <div style={{ borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 13.5 }}>
            Chats ({threads.length})
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {threads.length === 0 ? (
              <div className="empty-state" style={{ padding: 24, fontSize: 12.5 }}>
                No chats started yet.
              </div>
            ) : (
              threads.map((t) => {
                const selected = activeThread?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveThread(t)}
                    style={{
                      width: '100%',
                      border: 'none',
                      borderBottom: '1px solid #f1f5f9',
                      background: selected ? '#eff6ff' : '#fff',
                      padding: '12px 14px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: t.is_group ? '#dbeafe' : '#e2e8f0',
                        color: t.is_group ? '#2563eb' : '#334155',
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 700,
                        fontSize: 13,
                        flexShrink: 0,
                      }}
                    >
                      {t.is_group ? <Users size={16} /> : (t.display_name || 'C')[0].toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {t.display_name}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {t.last_message || (t.is_group ? 'Team group chat' : 'No messages yet')}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div style={{ padding: 12, borderTop: '1px solid var(--border)' }}>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={openAddChat}>
              <MessageSquarePlus size={15} /> Add Chat
            </button>
          </div>
        </div>

        {/* Right Chat Area */}
        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f1f5f9' }}>
          {!activeThread ? (
            <div className="empty-state" style={{ margin: 'auto' }}>
              Select a chat or click <strong>Add Chat</strong> to start a conversation.
            </div>
          ) : (
            <>
              <div style={{ padding: '12px 18px', background: '#fff', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                <strong style={{ fontSize: 15 }}>{activeThread.display_name}</strong>
                {activeThread.is_group && <span className="badge badge-info">Team Group</span>}
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {messages.map((m) => {
                  const mine = m.sender_user_id === user?.id;
                  return (
                    <div
                      key={m.id}
                      style={{
                        alignSelf: mine ? 'flex-end' : 'flex-start',
                        maxWidth: '72%',
                        background: mine ? '#dcf8c6' : '#fff',
                        padding: '8px 12px',
                        borderRadius: 10,
                        boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                      }}
                    >
                      {!mine && activeThread.is_group && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', marginBottom: 2 }}>
                          {m.sender_name}
                        </div>
                      )}
                      <div style={{ fontSize: 13.5, color: '#0f172a' }}>{m.body}</div>
                      <div style={{ fontSize: 10, color: '#64748b', textAlign: 'right', marginTop: 3 }}>
                        {String(m.created_at || '').slice(11, 16)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={sendMessage} style={{ display: 'flex', gap: 10, padding: 12, background: '#fff', borderTop: '1px solid var(--border)' }}>
                <input
                  className="form-control"
                  placeholder="Type a message..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  <Send size={15} /> Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {showAddChat && (
        <Modal title="Start a New Chat" onClose={() => setShowAddChat(false)}>
          {users.length === 0 ? (
            <div className="empty-state">No other users available in this company.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => startChat(u.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    background: '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600 }}>{u.full_name || u.username}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.email || u.username}</div>
                  </div>
                  <span className="badge badge-info">Chat</span>
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
