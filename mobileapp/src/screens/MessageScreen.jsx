import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../services/api';

export default function MessageScreen() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/messages');
      setMessages(res || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSend = async () => {
    if (!title.trim() || !body.trim()) {
      Alert.alert('Validation', 'Please enter both title and message.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/messages', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), body: body.trim(), is_announcement: 1 }),
      });
      setTitle('');
      setBody('');
      setShowModal(false);
      load();
      Alert.alert('Sent', 'Announcement posted and employees notified.');
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to send message.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        <TouchableOpacity style={styles.postBtn} onPress={() => setShowModal(true)}>
          <Ionicons name="megaphone-outline" size={18} color="#fff" />
          <Text style={styles.postBtnText}>New Announcement</Text>
        </TouchableOpacity>

        {loading ? (
          <ActivityIndicator style={{ marginTop: 30 }} color="#4f46e5" />
        ) : messages.length === 0 ? (
          <Text style={styles.emptyText}>No messages or announcements yet.</Text>
        ) : (
          messages.map((m) => (
            <View key={m.id} style={styles.card}>
              <Text style={styles.title}>{m.title}</Text>
              <Text style={styles.body}>{m.body}</Text>
              <Text style={styles.meta}>
                {m.sender_name} · {m.created_at}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Post Announcement</Text>
            <TextInput
              style={styles.input}
              placeholder="Title"
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
              placeholder="Message body..."
              multiline
              value={body}
              onChangeText={setBody}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#e2e8f0' }]}
                onPress={() => setShowModal(false)}
              >
                <Text style={{ color: '#334155', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#4f46e5' }]}
                onPress={handleSend}
                disabled={saving}
              >
                <Text style={{ color: '#ffffff', fontWeight: '600' }}>
                  {saving ? 'Sending...' : 'Post'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa' },
  content: { padding: 16, paddingBottom: 32 },
  postBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 14,
  },
  postBtnText: { color: '#fff', fontWeight: '600', fontSize: 14.5 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e9f2',
    marginBottom: 12,
  },
  title: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  body: { fontSize: 13.5, color: '#334155', marginTop: 4 },
  meta: { fontSize: 11.5, color: '#94a3b8', marginTop: 8 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 30 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 14, padding: 18, gap: 12 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: '#f8fafc',
  },
  modalBtn: { flex: 1, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
