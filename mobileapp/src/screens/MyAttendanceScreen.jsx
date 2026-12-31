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

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function MyAttendanceScreen() {
  const [month, setMonth] = useState(currentMonthStr());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState({
    present: 0,
    absent: 0,
    od: 0,
    late: 0,
    early: 0,
  });
  const [days, setDays] = useState([]);

  const loadAttendance = useCallback(async (m) => {
    setLoading(true);
    try {
      const data = await apiFetch(`/attendance/my?month=${m}`);
      setSummary(data.summary || { present: 0, absent: 0, od: 0, late: 0, early: 0 });
      setDays(data.history || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance(month);
  }, [month, loadAttendance]);

  const statusColor = (status) => {
    if (status === 'Present') return '#16a34a';
    if (status === 'Absent') return '#dc2626';
    if (status === 'OD') return '#2563eb';
    if (status === 'Half Day') return '#d97706';
    return '#64748b';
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
            loadAttendance(month);
          }}
        />
      }
    >
      {/* Month Filter */}
      <View style={styles.monthBar}>
        <TouchableOpacity onPress={() => setMonth((m) => shiftMonth(m, -1))} style={styles.arrowBtn}>
          <Ionicons name="chevron-back" size={20} color="#334155" />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{month}</Text>
        <TouchableOpacity onPress={() => setMonth((m) => shiftMonth(m, 1))} style={styles.arrowBtn}>
          <Ionicons name="chevron-forward" size={20} color="#334155" />
        </TouchableOpacity>
      </View>

      {/* Summary */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: '#16a34a' }]}>{summary.present || 0}</Text>
          <Text style={styles.statLbl}>Present</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: '#dc2626' }]}>{summary.absent || 0}</Text>
          <Text style={styles.statLbl}>Absent</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: '#2563eb' }]}>{summary.od || 0}</Text>
          <Text style={styles.statLbl}>OD</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: '#d97706' }]}>{summary.late || 0}</Text>
          <Text style={styles.statLbl}>Late</Text>
        </View>
      </View>

      {/* All Days List */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Daily Attendance ({days.length} days)</Text>
        {loading ? (
          <ActivityIndicator style={{ paddingVertical: 24 }} color="#4f46e5" />
        ) : days.length === 0 ? (
          <Text style={styles.emptyText}>No records found for {month}</Text>
        ) : (
          days.map((d) => (
            <View key={d.attendance_date} style={styles.dayRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.dateText}>{d.attendance_date}</Text>
                <Text style={styles.timeText}>
                  In: {d.in_time || '--:--'} · Out: {d.out_time || '--:--'}
                </Text>
                <Text style={styles.remarksText}>{d.remarks || '-'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.statusText, { color: statusColor(d.status) }]}>
                  {d.status}
                </Text>
                {d.is_approved === 1 && (
                  <Text style={styles.approvedText}>Approved</Text>
                )}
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
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  arrowBtn: { padding: 6 },
  monthLabel: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  statVal: { fontSize: 18, fontWeight: '700' },
  statLbl: { fontSize: 11, color: '#64748b', marginTop: 2 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 10 },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dateText: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  timeText: { fontSize: 12, color: '#475569', marginTop: 2 },
  remarksText: { fontSize: 12, color: '#64748b', marginTop: 2 },
  statusText: { fontSize: 13, fontWeight: '700' },
  approvedText: { fontSize: 10.5, color: '#16a34a', fontWeight: '600', marginTop: 2 },
  emptyText: { textAlign: 'center', color: '#64748b', paddingVertical: 20 },
});
