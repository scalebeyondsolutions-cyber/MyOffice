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

function formatTime(dateTimeStr) {
  if (!dateTimeStr) return '--:--';
  const normalized = String(dateTimeStr).replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(dateTimeStr).slice(11, 16) || '--:--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function MyAttendanceScreen() {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [today, setToday] = useState(null);
  const [summary, setSummary] = useState({
    present: 0,
    late: 0,
    absent: 0,
    totalHours: 0,
  });
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadAttendance = useCallback(async () => {
    setError('');
    try {
      const data = await apiFetch('/attendance/my');
      setToday(data.today || null);
      setSummary(
        data.summary || { present: 0, late: 0, absent: 0, totalHours: 0 }
      );
      setHistory(data.history || []);
    } catch (err) {
      setError(err.message || 'Unable to load attendance.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAttendance();
  };

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      await apiFetch('/attendance/check-in', { method: 'POST' });
      await loadAttendance();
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
      await loadAttendance();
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
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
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

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons name="warning-outline" size={18} color="#dc2626" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Today's Attendance Card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Today's Attendance</Text>
          <View
            style={[
              styles.badge,
              checkedOut
                ? styles.badgeSuccess
                : checkedIn
                ? styles.badgeInfo
                : styles.badgeMuted,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                checkedOut
                  ? { color: '#16a34a' }
                  : checkedIn
                  ? { color: '#4f46e5' }
                  : { color: '#64748b' },
              ]}
            >
              {checkedOut
                ? 'Completed'
                : checkedIn
                ? today?.status || 'Checked In'
                : 'Not Checked In'}
            </Text>
          </View>
        </View>

        <View style={styles.timeRow}>
          <View style={styles.timeBox}>
            <Text style={styles.timeLabel}>Check In</Text>
            <Text style={styles.timeValue}>{formatTime(today?.check_in)}</Text>
          </View>
          <View style={styles.timeBox}>
            <Text style={styles.timeLabel}>Check Out</Text>
            <Text style={styles.timeValue}>{formatTime(today?.check_out)}</Text>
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
            <Ionicons name="checkmark-circle" size={20} color="#16a34a" />
            <Text style={styles.doneText}>
              You have completed attendance for today.
            </Text>
          </View>
        )}
      </View>

      {/* Monthly Summary */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#16a34a' }]}>
            {summary.present}
          </Text>
          <Text style={styles.statLabel}>Present</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#d97706' }]}>
            {summary.late}
          </Text>
          <Text style={styles.statLabel}>Late</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#dc2626' }]}>
            {summary.absent}
          </Text>
          <Text style={styles.statLabel}>Absent</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#4f46e5' }]}>
            {summary.totalHours}h
          </Text>
          <Text style={styles.statLabel}>Hours</Text>
        </View>
      </View>

      {/* History */}
      <View style={styles.card}>
        <Text style={[styles.cardTitle, { marginBottom: 12 }]}>
          Recent Attendance
        </Text>
        {loading ? (
          <ActivityIndicator style={{ paddingVertical: 20 }} color="#4f46e5" />
        ) : history.length === 0 ? (
          <Text style={styles.emptyText}>No attendance records yet.</Text>
        ) : (
          history.map((item) => (
            <View key={item.id} style={styles.historyRow}>
              <View>
                <Text style={styles.historyDate}>{item.attendance_date}</Text>
                <Text style={styles.historyTimes}>
                  In: {formatTime(item.check_in)} · Out:{' '}
                  {formatTime(item.check_out)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text
                  style={[
                    styles.historyStatus,
                    item.status === 'Present'
                      ? { color: '#16a34a' }
                      : item.status === 'Late'
                      ? { color: '#d97706' }
                      : { color: '#dc2626' },
                  ]}
                >
                  {item.status}
                </Text>
                <Text style={styles.historyHours}>
                  {item.hours != null ? `${item.hours} hrs` : '--'}
                </Text>
              </View>
            </View>
          ))
        )}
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
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fee2e2',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  errorText: { color: '#dc2626', fontSize: 13, flex: 1 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeSuccess: { backgroundColor: '#dcfce7' },
  badgeInfo: { backgroundColor: '#eef2ff' },
  badgeMuted: { backgroundColor: '#f1f5f9' },
  badgeText: { fontSize: 12, fontWeight: '600' },
  timeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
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
  statsGrid: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  statValue: { fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 11.5, color: '#64748b', marginTop: 2 },
  emptyText: { textAlign: 'center', color: '#64748b', paddingVertical: 16 },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  historyDate: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  historyTimes: { fontSize: 12, color: '#64748b', marginTop: 2 },
  historyStatus: { fontSize: 13, fontWeight: '700' },
  historyHours: { fontSize: 12, color: '#64748b', marginTop: 2 },
});
