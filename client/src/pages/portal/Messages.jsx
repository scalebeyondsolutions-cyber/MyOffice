import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Send, Search, Megaphone, Check, CheckCheck, MessageCircle } from 'lucide-react';
import { apiFetch } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';

function formatShortTime(ts) {
  if (!ts) return '';
  const d = new Date(String(ts).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(ts).slice(11, 16);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

function formatBubbleTime(ts) {
  if (!ts) return '';
  const d = new Date(String(ts).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(ts).slice(11, 16);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getInitial(name) {
  return (name || 'U').trim().charAt(0).toUpperCase();
}

export default function Messages() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [contacts, setContacts] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [search, setSearch] = useState('');

  // 'announcements' or user_id (number)
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const bottomRef = useRef(null);

  const loadContacts = useCallback(async (silent = false) => {
    if (!silent) setLoadingContacts(true);
    try {
      const [cRes, aRes] = await Promise.all([
        apiFetch('/messages/contacts'),
        apiFetch('/messages'),
      ]);
      setContacts(cRes || []);
      setAnnouncements(aRes || []);
    } catch (err) {
      if (!silent) addToast(err.message, 'error');
    } finally {
      if (!silent) setLoadingContacts(false);
    }
  }, [addToast]);

  const loadConversation = useCallback(
    async (peerId, silent = false) => {
      if (!peerId || peerId === 'announcements') return;
      if (!silent) setLoadingMessages(true);
      try {
        const res = await apiFetch(`/messages/conversation/${peerId}`);
        setMessages(res || []);
      } catch (err) {
        if (!silent) addToast(err.message, 'error');
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    loadContacts(false);
  }, [loadContacts]);

  // Select conversation when activeChat changes
  useEffect(() => {
    if (activeChat && activeChat !== 'announcements') {
      loadConversation(activeChat, false);
    }
  }, [activeChat, loadConversation]);

  // Poll every 5 seconds for live updates
  useEffect(() => {
    const interval = setInterval(() => {
      loadContacts(true);
      if (activeChat && activeChat !== 'announcements') {
        loadConversation(activeChat, true);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [activeChat, loadContacts, loadConversation]);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeChat]);

  const handleSendDirect = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeChat || activeChat === 'announcements') return;
    setSending(true);
    try {
      const sent = await apiFetch('/messages/send', {
        method: 'POST',
        body: JSON.stringify({
          recipient_user_id: activeChat,
          body: text.trim(),
        }),
      });
      setMessages((prev) => [...prev, sent]);
      setText('');
      loadContacts(true);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setSending(true);
    try {
      await apiFetch('/messages', {
        method: 'POST',
        body: JSON.stringify({
          title: annTitle.trim(),
          body: annBody.trim(),
          is_announcement: 1,
        }),
      });
      addToast('Announcement posted to all staff', 'success');
      setAnnTitle('');
      setAnnBody('');
      loadContacts(true);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const filteredContacts = contacts.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.emp_id || '').toLowerCase().includes(q) ||
      (c.department || '').toLowerCase().includes(q)
    );
  });

  const activeContact =
    activeChat && activeChat !== 'announcements'
      ? contacts.find((c) => c.user_id === activeChat)
      : null;

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 14 }}>
        <div>
          <h1 className="page-title">Messages</h1>
          <p className="page-subtitle">Chat directly with staff or post company announcements</p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          height: 'calc(100vh - 175px)',
          minHeight: 500,
          background: '#ffffff',
          border: '1px solid #e5e9f2',
          borderRadius: 14,
          overflow: 'hidden',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
        }}
      >
        {/* Left Sidebar: Contacts */}
        <div
          style={{
            borderRight: '1px solid #e5e9f2',
            display: 'flex',
            flexDirection: 'column',
            background: '#ffffff',
            minHeight: 0,
          }}
        >
          {/* Search */}
          <div style={{ padding: 12, borderBottom: '1px solid #f1f5f9' }}>
            <div className="search-box" style={{ width: '100%' }}>
              <Search size={15} />
              <input
                className="input"
                placeholder="Search staff..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: '100%', background: '#f1f5f9', border: 'none' }}
              />
            </div>
          </div>

          {/* Contact List */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {/* Pinned Company Announcements */}
            <div
              onClick={() => setActiveChat('announcements')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                cursor: 'pointer',
                borderBottom: '1px solid #f1f5f9',
                background: activeChat === 'announcements' ? '#eef2ff' : '#ffffff',
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: '#dcfce7',
                  color: '#15803d',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Megaphone size={19} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>
                    Company Announcements
                  </span>
                  <span style={{ fontSize: 11, color: '#64748b' }}>
                    {announcements[0] ? formatShortTime(announcements[0].created_at) : ''}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    color: '#64748b',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {announcements[0] ? announcements[0].title : 'Broadcast to all staff'}
                </div>
              </div>
            </div>

            {loadingContacts ? (
              <div style={{ padding: 20, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
                Loading staff...
              </div>
            ) : filteredContacts.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
                No staff found
              </div>
            ) : (
              filteredContacts.map((c) => {
                const selected = activeChat === c.user_id;
                return (
                  <div
                    key={c.user_id}
                    onClick={() => {
                      setActiveChat(c.user_id);
                      if (c.unread_count > 0) {
                        setContacts((prev) =>
                          prev.map((item) =>
                            item.user_id === c.user_id ? { ...item, unread_count: 0 } : item
                          )
                        );
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      cursor: 'pointer',
                      borderBottom: '1px solid #f1f5f9',
                      background: selected ? '#eef2ff' : '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: '50%',
                        background: '#4f46e5',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: 15,
                        flexShrink: 0,
                      }}
                    >
                      {getInitial(c.name)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontWeight: 600,
                            fontSize: 13.5,
                            color: '#0f172a',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {c.name}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            color: c.unread_count > 0 ? '#16a34a' : '#94a3b8',
                            fontWeight: c.unread_count > 0 ? 700 : 400,
                            flexShrink: 0,
                          }}
                        >
                          {formatShortTime(c.last_message_time)}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <span
                          style={{
                            fontSize: 12.5,
                            color: '#64748b',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {c.last_message
                            ? `${c.last_sender_id === user?.id ? 'You: ' : ''}${c.last_message}`
                            : c.department || c.role_name || 'Start chatting'}
                        </span>
                        {c.unread_count > 0 && (
                          <span
                            style={{
                              background: '#16a34a',
                              color: '#ffffff',
                              borderRadius: 999,
                              minWidth: 20,
                              height: 20,
                              padding: '0 6px',
                              fontSize: 11,
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {c.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Chat Box */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            background: '#efeae2',
          }}
        >
          {!activeChat ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#64748b',
                gap: 10,
                background: '#f8fafc',
              }}
            >
              <MessageCircle size={48} color="#cbd5e1" />
              <div style={{ fontSize: 16, fontWeight: 700, color: '#334155' }}>
                Select a staff member to start chatting
              </div>
              <div style={{ fontSize: 13 }}>
                Or open Company Announcements to broadcast a message to everyone.
              </div>
            </div>
          ) : activeChat === 'announcements' ? (
            <>
              {/* Announcements Header */}
              <div
                style={{
                  padding: '12px 18px',
                  background: '#ffffff',
                  borderBottom: '1px solid #e5e9f2',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    background: '#dcfce7',
                    color: '#15803d',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Megaphone size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>Company Announcements</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Messages posted here notify all staff
                  </div>
                </div>
              </div>

              {/* Announcements List */}
              <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {announcements.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#64748b', marginTop: 40 }}>
                    No announcements yet.
                  </div>
                ) : (
                  announcements.map((a) => (
                    <div
                      key={a.id}
                      style={{
                        background: '#ffffff',
                        borderRadius: 12,
                        padding: '12px 16px',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                        maxWidth: '80%',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>{a.title}</div>
                      <div style={{ fontSize: 13.5, color: '#334155', marginTop: 4, whiteSpace: 'pre-wrap' }}>
                        {a.body}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 6 }}>
                        {a.sender_name} ({a.sender_role}) · {a.created_at}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Post Announcement Composer */}
              <form
                onSubmit={handlePostAnnouncement}
                style={{
                  padding: 12,
                  background: '#f0f2f5',
                  borderTop: '1px solid #e5e9f2',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <input
                  className="input"
                  placeholder="Title..."
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  style={{ width: 180, background: '#ffffff' }}
                  required
                />
                <input
                  className="input"
                  placeholder="Type announcement message..."
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  style={{ flex: 1, background: '#ffffff' }}
                  required
                />
                <button
                  type="submit"
                  disabled={sending}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    border: 'none',
                    background: '#16a34a',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <Send size={18} />
                </button>
              </form>
            </>
          ) : (
            <>
              {/* Direct Chat Header */}
              <div
                style={{
                  padding: '12px 18px',
                  background: '#ffffff',
                  borderBottom: '1px solid #e5e9f2',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    background: '#4f46e5',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                  }}
                >
                  {getInitial(activeContact?.name)}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
                    {activeContact?.name || 'Staff'}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {[activeContact?.emp_id, activeContact?.department || activeContact?.role_name]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
              </div>

              {/* Direct Chat Messages */}
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '16px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {loadingMessages ? (
                  <div style={{ textAlign: 'center', color: '#64748b', marginTop: 30 }}>
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div
                    style={{
                      alignSelf: 'center',
                      background: '#fff8db',
                      color: '#854d0e',
                      padding: '6px 14px',
                      borderRadius: 8,
                      fontSize: 12.5,
                      marginTop: 20,
                    }}
                  >
                    No messages yet. Say hello!
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_user_id === user?.id;
                    return (
                      <div
                        key={m.id}
                        style={{
                          display: 'flex',
                          justifyContent: isMine ? 'flex-end' : 'flex-start',
                        }}
                      >
                        <div
                          style={{
                            maxWidth: '68%',
                            background: isMine ? '#d9fdd3' : '#ffffff',
                            color: '#111b21',
                            padding: '8px 12px 6px 12px',
                            borderRadius: isMine ? '10px 0 10px 10px' : '0 10px 10px 10px',
                            boxShadow: '0 1px 1px rgba(11, 20, 26, 0.12)',
                            fontSize: 13.5,
                            lineHeight: 1.4,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          <div>{m.body}</div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'flex-end',
                              gap: 4,
                              marginTop: 3,
                              fontSize: 10.5,
                              color: '#667781',
                            }}
                          >
                            <span>{formatBubbleTime(m.created_at)}</span>
                            {isMine &&
                              (m.is_read ? (
                                <CheckCheck size={14} color="#53bdeb" />
                              ) : (
                                <Check size={14} color="#667781" />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Direct Message Input */}
              <form
                onSubmit={handleSendDirect}
                style={{
                  padding: '10px 14px',
                  background: '#f0f2f5',
                  borderTop: '1px solid #e5e9f2',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <input
                  className="input"
                  placeholder="Type a message..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  style={{
                    flex: 1,
                    background: '#ffffff',
                    borderRadius: 999,
                    padding: '10px 16px',
                  }}
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    border: 'none',
                    background: text.trim() ? '#16a34a' : '#94a3b8',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: text.trim() ? 'pointer' : 'default',
                    flexShrink: 0,
                  }}
                >
                  <Send size={18} />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
