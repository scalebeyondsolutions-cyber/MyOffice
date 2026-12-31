import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatShortTime(ts) {
  if (!ts) return '';
  const d = new Date(String(ts).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(ts).slice(11, 16);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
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

export default function MessageScreen() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // null = contacts list, 'announcements' = broadcast feed, or contact object
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  // Announcement composer modal
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const scrollRef = useRef(null);

  const loadContacts = useCallback(async (silent = false) => {
    try {
      const [cRes, aRes] = await Promise.all([
        apiFetch('/messages/contacts'),
        apiFetch('/messages'),
      ]);
      setContacts(cRes || []);
      setAnnouncements(aRes || []);
    } catch {
      // ignore
    } finally {
      if (!silent) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const loadConversation = useCallback(async (peerId, silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const res = await apiFetch(`/messages/conversation/${peerId}`);
      setMessages(res || []);
    } catch {
      // ignore
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
  }, []);

  useEffect(() => {
    loadContacts(false);
  }, [loadContacts]);

  // Poll every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      loadContacts(true);
      if (activeChat && activeChat !== 'announcements') {
        loadConversation(activeChat.user_id, true);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [activeChat, loadContacts, loadConversation]);

  const openChat = (contact) => {
    setActiveChat(contact);
    setMessages([]);
    loadConversation(contact.user_id, false);
    if (contact.unread_count > 0) {
      setContacts((prev) =>
        prev.map((c) => (c.user_id === contact.user_id ? { ...c, unread_count: 0 } : c))
      );
    }
  };

  const handleSend = async () => {
    if (!text.trim() || !activeChat || activeChat === 'announcements') return;
    const msgText = text.trim();
    setSending(true);
    try {
      const sent = await apiFetch('/messages/send', {
        method: 'POST',
        body: JSON.stringify({
          recipient_user_id: activeChat.user_id,
          body: msgText,
        }),
      });
      setMessages((prev) => [...prev, sent]);
      setText('');
      loadContacts(true);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      Alert.alert('Send Failed', err.message || 'Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handlePostAnnouncement = async () => {
    if (!annTitle.trim() || !annBody.trim()) {
      Alert.alert('Validation', 'Please enter both title and message.');
      return;
    }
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
      setAnnTitle('');
      setAnnBody('');
      setShowAnnModal(false);
      loadContacts(true);
      Alert.alert('Sent', 'Announcement posted to all staff.');
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to post announcement.');
    } finally {
      setSending(false);
    }
  };

  // Active 1-on-1 Chat View
  if (activeChat && activeChat !== 'announcements') {
    return (
      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        {/* Chat Header */}
        <View style={styles.chatHeader}>
          <TouchableOpacity
            onPress={() => {
              setActiveChat(null);
              loadContacts(true);
            }}
            style={{ paddingRight: 8 }}
          >
            <Ionicons name="arrow-back" size={24} color="#0f172a" />
          </TouchableOpacity>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitial(activeChat.name)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.chatHeaderName}>{activeChat.name}</Text>
            <Text style={styles.chatHeaderSub}>
              {[activeChat.emp_id, activeChat.department || activeChat.role_name]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </View>

        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          style={styles.bubblesArea}
          contentContainerStyle={{ padding: 14, paddingBottom: 18 }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          {loadingMsgs ? (
            <ActivityIndicator style={{ marginTop: 30 }} color="#16a34a" />
          ) : messages.length === 0 ? (
            <View style={styles.emptyChatBanner}>
              <Text style={styles.emptyChatText}>No messages yet. Say hello!</Text>
            </View>
          ) : (
            messages.map((m) => {
              const isMine = m.sender_user_id === user?.id;
              return (
                <View
                  key={m.id}
                  style={[styles.bubbleRow, isMine ? styles.rowRight : styles.rowLeft]}
                >
                  <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleOther]}>
                    <Text style={styles.bubbleText}>{m.body}</Text>
                    <View style={styles.bubbleMeta}>
                      <Text style={styles.bubbleTime}>{formatBubbleTime(m.created_at)}</Text>
                      {isMine && (
                        <Ionicons
                          name={m.is_read ? 'checkmark-done' : 'checkmark'}
                          size={14}
                          color={m.is_read ? '#53bdeb' : '#667781'}
                        />
                      )}
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* Composer */}
        <View style={styles.composer}>
          <TextInput
            style={styles.composerInput}
            placeholder="Type a message..."
            value={text}
            onChangeText={setText}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: text.trim() ? '#16a34a' : '#94a3b8' }]}
            onPress={handleSend}
            disabled={sending || !text.trim()}
          >
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // Company Announcements View
  if (activeChat === 'announcements') {
    return (
      <View style={styles.container}>
        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={() => setActiveChat(null)} style={{ paddingRight: 8 }}>
            <Ionicons name="arrow-back" size={24} color="#0f172a" />
          </TouchableOpacity>
          <View style={[styles.avatar, { backgroundColor: '#dcfce7' }]}>
            <Ionicons name="megaphone-outline" size={20} color="#15803d" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.chatHeaderName}>Company Announcements</Text>
            <Text style={styles.chatHeaderSub}>Broadcast to all staff</Text>
          </View>
          <TouchableOpacity
            style={styles.newAnnBtn}
            onPress={() => setShowAnnModal(true)}
          >
            <Ionicons name="add" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
          {announcements.length === 0 ? (
            <Text style={styles.emptyText}>No announcements yet.</Text>
          ) : (
            announcements.map((a) => (
              <View key={a.id} style={styles.annCard}>
                <Text style={styles.annTitle}>{a.title}</Text>
                <Text style={styles.annBody}>{a.body}</Text>
                <Text style={styles.annMeta}>
                  {a.sender_name} · {a.created_at}
                </Text>
              </View>
            ))
          )}
        </ScrollView>

        <Modal visible={showAnnModal} animationType="slide" transparent>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>New Announcement</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Title"
                value={annTitle}
                onChangeText={setAnnTitle}
              />
              <TextInput
                style={[styles.modalInput, { height: 90, textAlignVertical: 'top' }]}
                placeholder="Message body..."
                multiline
                value={annBody}
                onChangeText={setAnnBody}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: '#e2e8f0' }]}
                  onPress={() => setShowAnnModal(false)}
                >
                  <Text style={{ color: '#334155', fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: '#16a34a' }]}
                  onPress={handlePostAnnouncement}
                  disabled={sending}
                >
                  <Text style={{ color: '#fff', fontWeight: '600' }}>
                    {sending ? 'Posting...' : 'Post'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // Contacts List View
  const filtered = contacts.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.emp_id || '').toLowerCase().includes(q) ||
      (c.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color="#64748b" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search staff..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadContacts(false);
            }}
          />
        }
      >
        {/* Pinned Company Announcements */}
        <TouchableOpacity
          style={styles.contactRow}
          onPress={() => setActiveChat('announcements')}
        >
          <View style={[styles.avatar, { backgroundColor: '#dcfce7' }]}>
            <Ionicons name="megaphone-outline" size={20} color="#15803d" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.rowTop}>
              <Text style={styles.contactName}>Company Announcements</Text>
              <Text style={styles.contactTime}>
                {announcements[0] ? formatShortTime(announcements[0].created_at) : ''}
              </Text>
            </View>
            <Text style={styles.contactLast} numberOfLines={1}>
              {announcements[0] ? announcements[0].title : 'Tap to view or post announcements'}
            </Text>
          </View>
        </TouchableOpacity>

        {loading ? (
          <ActivityIndicator style={{ marginTop: 30 }} color="#4f46e5" />
        ) : filtered.length === 0 ? (
          <Text style={styles.emptyText}>No staff members found.</Text>
        ) : (
          filtered.map((c) => (
            <TouchableOpacity
              key={c.user_id}
              style={styles.contactRow}
              onPress={() => openChat(c)}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitial(c.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.rowTop}>
                  <Text style={styles.contactName} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text
                    style={[
                      styles.contactTime,
                      c.unread_count > 0 && { color: '#16a34a', fontWeight: '700' },
                    ]}
                  >
                    {formatShortTime(c.last_message_time)}
                  </Text>
                </View>
                <View style={styles.rowBottom}>
                  <Text style={styles.contactLast} numberOfLines={1}>
                    {c.last_message
                      ? `${c.last_sender_id === user?.id ? 'You: ' : ''}${c.last_message}`
                      : c.department || c.role_name || 'Tap to chat'}
                  </Text>
                  {c.unread_count > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{c.unread_count}</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  chatContainer: { flex: 1, backgroundColor: '#efeae2' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 12,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0f172a' },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#ffffff', fontWeight: '700', fontSize: 16 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  contactName: { fontSize: 15, fontWeight: '700', color: '#0f172a', flex: 1 },
  contactTime: { fontSize: 11.5, color: '#94a3b8', marginLeft: 8 },
  contactLast: { fontSize: 13, color: '#64748b', flex: 1 },
  unreadBadge: {
    backgroundColor: '#16a34a',
    borderRadius: 999,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  unreadText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e9f2',
  },
  chatHeaderName: { fontSize: 15.5, fontWeight: '700', color: '#0f172a' },
  chatHeaderSub: { fontSize: 12, color: '#64748b' },
  bubblesArea: { flex: 1, backgroundColor: '#efeae2' },
  emptyChatBanner: {
    alignSelf: 'center',
    backgroundColor: '#fff8db',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 20,
  },
  emptyChatText: { fontSize: 12.5, color: '#854d0e' },
  bubbleRow: { flexDirection: 'row', marginBottom: 6 },
  rowRight: { justifyContent: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bubbleMine: { backgroundColor: '#d9fdd3', borderTopRightRadius: 2 },
  bubbleOther: { backgroundColor: '#ffffff', borderTopLeftRadius: 2 },
  bubbleText: { fontSize: 14, color: '#111b21', lineHeight: 19 },
  bubbleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 2,
  },
  bubbleTime: { fontSize: 10.5, color: '#667781' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 8,
    backgroundColor: '#f0f2f5',
    borderTopWidth: 1,
    borderTopColor: '#e5e9f2',
  },
  composerInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newAnnBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  annCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  annTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  annBody: { fontSize: 13.5, color: '#334155', marginTop: 4 },
  annMeta: { fontSize: 11.5, color: '#94a3b8', marginTop: 6 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 30 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 14, padding: 18, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  modalInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: '#f8fafc',
  },
  modalBtn: { flex: 1, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
