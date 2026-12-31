import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../services/api';

export default function NotificationsScreen() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/notifications');
      setItems(res.data || []);
      setUnreadCount(res.unreadCount || 0);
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

  const markRead = async (id) => {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
      load();
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'PATCH' });
      load();
    } catch {
      // ignore
    }
  };

  return (
    <ScrollView
      style={styles.container}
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
      {unreadCount > 0 && (
        <TouchableOpacity style={styles.markAllBtn} onPress={markAllRead}>
          <Ionicons name="checkmark-done-outline" size={18} color="#4f46e5" />
          <Text style={styles.markAllText}>Mark All Read ({unreadCount})</Text>
        </TouchableOpacity>
      )}

      {loading ? (
        <ActivityIndicator style={{ marginTop: 30 }} color="#4f46e5" />
      ) : items.length === 0 ? (
        <Text style={styles.emptyText}>No notifications yet.</Text>
      ) : (
        items.map((n) => (
          <TouchableOpacity
            key={n.id}
            style={[styles.card, !n.is_read && styles.unreadCard]}
            onPress={() => !n.is_read && markRead(n.id)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons
                name="notifications"
                size={18}
                color={n.is_read ? '#94a3b8' : '#4f46e5'}
              />
              <Text style={styles.title}>{n.title}</Text>
            </View>
            <Text style={styles.message}>{n.message}</Text>
            <Text style={styles.time}>{n.created_at}</Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa' },
  content: { padding: 16, paddingBottom: 32 },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#eef2ff',
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  markAllText: { color: '#4f46e5', fontWeight: '600', fontSize: 13.5 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e9f2',
    marginBottom: 10,
  },
  unreadCard: { backgroundColor: '#eef2ff', borderColor: '#c7d2fe' },
  title: { fontSize: 14.5, fontWeight: '700', color: '#0f172a', flex: 1 },
  message: { fontSize: 13, color: '#334155', marginTop: 6 },
  time: { fontSize: 11.5, color: '#94a3b8', marginTop: 6 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 30 },
});
