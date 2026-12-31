import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../services/api';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export default function CompanyCalendarScreen() {
  const [month, setMonth] = useState(currentMonthStr());
  const [holidays, setHolidays] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch('/holidays?page=1&limit=200'),
      apiFetch('/events?page=1&limit=200'),
    ])
      .then(([hRes, eRes]) => {
        setHolidays((hRes.data || []).filter((h) => h.is_active));
        setEvents((eRes.data || []).filter((e) => e.is_active));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const [year, mon] = month.split('-').map(Number);

  const shiftMonth = (delta) => {
    const d = new Date(year, mon - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  };

  const monthDots = useMemo(() => {
    const map = {};
    const addDot = (ds, color) => {
      if (!ds.startsWith(month)) return;
      if (!map[ds]) map[ds] = [];
      if (!map[ds].includes(color)) map[ds].push(color);
    };
    holidays.forEach((h) => addDot(h.holiday_date, '#dc2626'));
    events.forEach((e) => {
      const color = e.event_type === 'Meeting' ? '#2563eb' : '#16a34a';
      const start = new Date(`${e.from_date}T00:00:00`);
      const end = new Date(`${e.to_date}T00:00:00`);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const ds = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        addDot(ds, color);
      }
    });
    return map;
  }, [holidays, events, month]);

  const firstDay = new Date(year, mon - 1, 1).getDay();
  const daysInMonth = new Date(year, mon, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const monthLabel = new Date(year, mon - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const filteredHolidays = holidays.filter((h) => h.holiday_date.startsWith(month));
  const filteredEvents = events.filter(
    (e) =>
      e.from_date.startsWith(month) ||
      e.to_date.startsWith(month) ||
      (e.from_date < `${month}-01` && e.to_date > `${month}-${pad2(daysInMonth)}`)
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.monthBar}>
        <TouchableOpacity onPress={() => shiftMonth(-1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-back" size={20} color="#334155" />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <TouchableOpacity onPress={() => shiftMonth(1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-forward" size={20} color="#334155" />
        </TouchableOpacity>
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#dc2626' }]} />
          <Text style={styles.legendText}>Holiday</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#16a34a' }]} />
          <Text style={styles.legendText}>Event</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#2563eb' }]} />
          <Text style={styles.legendText}>Meeting</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 30 }} color="#4f46e5" />
      ) : (
        <>
          <View style={styles.card}>
            <View style={styles.calGrid}>
              {WEEKDAYS.map((w, i) => (
                <View key={i} style={styles.calHeaderCell}>
                  <Text style={styles.calHeaderText}>{w}</Text>
                </View>
              ))}
              {cells.map((day, idx) => {
                if (!day) return <View key={`e-${idx}`} style={styles.calCell} />;
                const ds = `${year}-${pad2(mon)}-${pad2(day)}`;
                const dots = monthDots[ds] || [];
                return (
                  <View key={ds} style={styles.calCell}>
                    <Text style={styles.dayNum}>{day}</Text>
                    <View style={styles.dotsRow}>
                      {dots.map((c, i) => (
                        <View key={i} style={[styles.dot, { backgroundColor: c }]} />
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Holidays ({filteredHolidays.length})</Text>
            {filteredHolidays.length === 0 ? (
              <Text style={styles.emptyText}>No holidays this month</Text>
            ) : (
              filteredHolidays.map((h) => (
                <View key={h.id} style={styles.itemRow}>
                  <Text style={styles.itemName}>{h.name}</Text>
                  <Text style={[styles.itemDate, { color: '#dc2626' }]}>{h.holiday_date}</Text>
                </View>
              ))
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Events & Meetings ({filteredEvents.length})</Text>
            {filteredEvents.length === 0 ? (
              <Text style={styles.emptyText}>No events or meetings this month</Text>
            ) : (
              filteredEvents.map((e) => (
                <View key={e.id} style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{e.name}</Text>
                    <Text style={styles.itemSub}>{e.event_type || 'Event'}</Text>
                  </View>
                  <Text
                    style={[
                      styles.itemDate,
                      { color: e.event_type === 'Meeting' ? '#2563eb' : '#16a34a' },
                    ]}
                  >
                    {e.from_date === e.to_date ? e.from_date : `${e.from_date} → ${e.to_date}`}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      )}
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
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e9f2',
  },
  arrowBtn: { padding: 6 },
  monthLabel: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  legendRow: { flexDirection: 'row', gap: 16, marginBottom: 12, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e9f2',
    marginBottom: 14,
  },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calHeaderCell: { width: '14.28%', alignItems: 'center', paddingVertical: 6 },
  calHeaderText: { fontSize: 12, fontWeight: '700', color: '#64748b' },
  calCell: { width: '14.28%', height: 46, alignItems: 'center', justifyContent: 'center' },
  dayNum: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  dotsRow: { flexDirection: 'row', gap: 3, marginTop: 3 },
  sectionTitle: { fontSize: 14.5, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  itemName: { fontSize: 13.5, fontWeight: '600', color: '#0f172a' },
  itemSub: { fontSize: 11.5, color: '#64748b' },
  itemDate: { fontSize: 12, fontWeight: '700' },
  emptyText: { fontSize: 13, color: '#64748b', paddingVertical: 6 },
});
