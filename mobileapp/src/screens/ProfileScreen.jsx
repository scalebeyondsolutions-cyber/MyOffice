import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { ENV } from '../config/env';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const initial = (user?.name || 'E').charAt(0).toUpperCase();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {user?.profile_image ? (
          <Image source={{ uri: user.profile_image }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
        )}

        <Text style={styles.name}>{user?.name || 'Employee'}</Text>
        <Text style={styles.email}>{user?.email || ''}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user?.role_name || 'Employee'}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Environment</Text>
        <Text style={styles.infoValue}>{ENV.APP_ENV}</Text>
        <Text style={[styles.infoLabel, { marginTop: 12 }]}>API Base URL</Text>
        <Text style={styles.infoValue}>{ENV.API_URL}</Text>
        <Text style={[styles.infoLabel, { marginTop: 12 }]}>
          Default Post-Login Screen
        </Text>
        <Text style={styles.infoValue}>{ENV.DEFAULT_POST_LOGIN_SCREEN}</Text>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Ionicons name="log-out-outline" size={18} color="#dc2626" />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa', padding: 16 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e9f2',
    marginBottom: 14,
  },
  avatar: { width: 72, height: 72, borderRadius: 36, marginBottom: 12 },
  avatarFallback: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#eef2ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#4f46e5' },
  name: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  email: { fontSize: 13.5, color: '#64748b', marginTop: 2 },
  roleBadge: {
    marginTop: 10,
    backgroundColor: '#eef2ff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  roleText: { color: '#4f46e5', fontWeight: '600', fontSize: 12.5 },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e9f2',
    marginBottom: 16,
  },
  infoLabel: { fontSize: 11.5, fontWeight: '600', color: '#64748b' },
  infoValue: { fontSize: 13.5, color: '#0f172a', marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fee2e2',
    borderRadius: 10,
    height: 46,
  },
  logoutText: { color: '#dc2626', fontSize: 14.5, fontWeight: '600' },
});
