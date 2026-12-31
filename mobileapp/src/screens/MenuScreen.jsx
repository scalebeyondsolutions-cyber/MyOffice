import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';

const MENU_ITEMS = [
  { key: 'MyTask', title: 'My Task', icon: 'checkbox-outline', color: '#4f46e5', bg: '#eef2ff' },
  { key: 'MyAttendance', title: 'My Attendance', icon: 'calendar-outline', color: '#16a34a', bg: '#dcfce7' },
  { key: 'MyWorkStatus', title: 'My Work Status', icon: 'briefcase-outline', color: '#0284c7', bg: '#e0f2fe' },
  { key: 'Permission', title: 'Permission', icon: 'time-outline', color: '#d97706', bg: '#fef3c7' },
  { key: 'LeaveRequest', title: 'Leave Request', icon: 'document-text-outline', color: '#dc2626', bg: '#fee2e2' },
  { key: 'Notifications', title: 'Notifications', icon: 'notifications-outline', color: '#7c3aed', bg: '#f3e8ff' },
  { key: 'CompanyCalendar', title: 'Company Calendar', icon: 'calendar-number-outline', color: '#0d9488', bg: '#ccfbf1' },
  { key: 'SalarySlip', title: 'Salary Slip', icon: 'wallet-outline', color: '#2563eb', bg: '#dbeafe' },
];

export default function MenuScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [today, setToday] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [att, notif] = await Promise.all([
        apiFetch('/attendance/my'),
        apiFetch('/notifications').catch(() => ({ unreadCount: 0 })),
      ]);
      setToday(att.today || null);
      setUnreadCount(notif.unreadCount || 0);
    } catch {
      // ignore initial error on dashboard
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const unsub = navigation.addListener('focus', loadData);
    return unsub;
  }, [navigation, loadData]);

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      await apiFetch('/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ source: 'Mobile App' }),
      });
      await loadData();
      Alert.alert('Checked In', 'Your check-in has been recorded.');
    } catch (err) {
      Alert.alert('Check-In Failed', err.message || 'Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      await apiFetch('/attendance/check-out', { method: 'POST' });
      await loadData();
      Alert.alert('Checked Out', 'Your check-out has been recorded.');
    } catch (err) {
      Alert.alert('Check-Out Failed', err.message || 'Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const checkedIn = Boolean(today?.check_in);
  const checkedOut = Boolean(today?.check_out);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadData();
          }}
        />
      }
    >
      {/* Header Greeting */}
      <View style={styles.headerCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>Hello, {user?.name || 'Employee'}</Text>
          <Text style={styles.dateText}>
            {now.toLocaleDateString(undefined, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
          <Text style={styles.clockText}>{now.toLocaleTimeString()}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={20} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Check In / Check Out Card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Today's Attendance</Text>
          <View
            style={[
              styles.badge,
              checkedOut ? styles.badgeSuccess : checkedIn ? styles.badgeInfo : styles.badgeMuted,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                { color: checkedOut ? '#16a34a' : checkedIn ? '#4f46e5' : '#64748b' },
              ]}
            >
              {checkedOut ? 'Completed' : checkedIn ? 'Checked In' : 'Not Checked In'}
            </Text>
          </View>
        </View>

        <View style={styles.timeRow}>
          <View style={styles.timeBox}>
            <Text style={styles.timeLabel}>In Time</Text>
            <Text style={styles.timeValue}>{today?.in_time || '--:--'}</Text>
          </View>
          <View style={styles.timeBox}>
            <Text style={styles.timeLabel}>Out Time</Text>
            <Text style={styles.timeValue}>{today?.out_time || '--:--'}</Text>
          </View>
          <View style={styles.timeBox}>
            <Text style={styles.timeLabel}>Hours</Text>
            <Text style={styles.timeValue}>
              {today?.hours != null ? `${today.hours}h` : '--'}
            </Text>
          </View>
        </View>

        {!checkedIn ? (
          <TouchableOpacity
            style={[styles.actionBtn, styles.checkInBtn]}
            onPress={handleCheckIn}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="log-in-outline" size={20} color="#ffffff" />
                <Text style={styles.actionBtnText}>Check In Now</Text>
              </>
            )}
          </TouchableOpacity>
        ) : !checkedOut ? (
          <TouchableOpacity
            style={[styles.actionBtn, styles.checkOutBtn]}
            onPress={handleCheckOut}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="log-out-outline" size={20} color="#ffffff" />
                <Text style={styles.actionBtnText}>Check Out Now</Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.doneBanner}>
            <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
            <Text style={styles.doneText}>Attendance completed for today</Text>
          </View>
        )}
      </View>

      {/* Menus Grid */}
      <Text style={styles.sectionTitle}>Menus</Text>
      <View style={styles.menuGrid}>
        {MENU_ITEMS.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={styles.menuCard}
            onPress={() => navigation.navigate(item.key)}
            activeOpacity={0.75}
          >
            <View style={[styles.iconWrap, { backgroundColor: item.bg }]}>
              <Ionicons name={item.icon} size={24} color={item.color} />
              {item.key === 'Notifications' && unreadCount > 0 && (
                <View style={styles.notifDot}>
                  <Text style={styles.notifDotText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.menuTitle}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa' },
  content: { padding: 16, paddingBottom: 32 },
  headerCard: {
    backgroundColor: '#4f46e5',
    borderRadius: 14,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  greeting: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  dateText: { color: '#e0e7ff', fontSize: 12.5, marginTop: 2 },
  clockText: { color: '#ffffff', fontSize: 22, fontWeight: '700', marginTop: 6 },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeSuccess: { backgroundColor: '#dcfce7' },
  badgeInfo: { backgroundColor: '#eef2ff' },
  badgeMuted: { backgroundColor: '#f1f5f9' },
  badgeText: { fontSize: 12, fontWeight: '600' },
  timeRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  timeBox: {
    flex: 1,
    backgroundColor: '#f9fafc',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  timeLabel: { fontSize: 11.5, color: '#64748b' },
  timeValue: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginTop: 2 },
  actionBtn: {
    height: 46,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  checkInBtn: { backgroundColor: '#16a34a' },
  checkOutBtn: { backgroundColor: '#dc2626' },
  actionBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#dcfce7',
    padding: 12,
    borderRadius: 10,
  },
  doneText: { color: '#15803d', fontWeight: '600', fontSize: 13.5 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 10 },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  menuCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  notifDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#dc2626',
    borderRadius: 999,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notifDotText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  menuTitle: { fontSize: 13.5, fontWeight: '600', color: '#0f172a', textAlign: 'center' },
});
