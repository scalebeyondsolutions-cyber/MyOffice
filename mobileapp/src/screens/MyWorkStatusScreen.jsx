import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../services/api';

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function MyWorkStatusScreen() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [workDate, setWorkDate] = useState(todayStr());
  const [project, setProject] = useState('');
  const [workDone, setWorkDone] = useState('');
  const [description, setDescription] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/work-status/my');
      setRows(res || []);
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

  const handleSave = async () => {
    if (!project.trim() || !workDone.trim()) {
      Alert.alert('Validation', 'Project and Work Done are required.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/work-status', {
        method: 'POST',
        body: JSON.stringify({
          work_date: workDate.trim() || todayStr(),
          project: project.trim(),
          work_done: workDone.trim(),
          description: description.trim() || null,
        }),
      });
      setShowModal(false);
      setProject('');
      setWorkDone('');
      setDescription('');
      setWorkDate(todayStr());
      load();
      Alert.alert('Saved', 'Work status updated.');
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to save work status.');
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
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add Work Status</Text>
        </TouchableOpacity>

        {loading ? (
          <ActivityIndicator style={{ marginTop: 30 }} color="#4f46e5" />
        ) : rows.length === 0 ? (
          <Text style={styles.emptyText}>No work status entries yet.</Text>
        ) : (
          rows.map((r) => (
            <View key={r.id} style={styles.card}>
              <View style={styles.rowHeader}>
                <Text style={styles.project}>{r.project}</Text>
                <Text style={styles.date}>{r.work_date}</Text>
              </View>
              <Text style={styles.workDone}>{r.work_done}</Text>
              {r.description ? <Text style={styles.desc}>{r.description}</Text> : null}
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Work Status</Text>
            <TextInput
              style={styles.input}
              placeholder="Date (YYYY-MM-DD)"
              value={workDate}
              onChangeText={setWorkDate}
            />
            <TextInput
              style={styles.input}
              placeholder="Project *"
              value={project}
              onChangeText={setProject}
            />
            <TextInput
              style={styles.input}
              placeholder="Work Done *"
              value={workDone}
              onChangeText={setWorkDone}
            />
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              placeholder="Description"
              multiline
              value={description}
              onChangeText={setDescription}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#e2e8f0' }]}
                onPress={() => setShowModal(false)}
              >
                <Text style={{ color: '#334155', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#4f46e5' }]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>
                  {saving ? 'Saving...' : 'Save'}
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
  addBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 14,
  },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 14.5 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e9f2',
    marginBottom: 10,
  },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  project: { fontSize: 14, fontWeight: '700', color: '#4f46e5' },
  date: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  workDone: { fontSize: 14.5, fontWeight: '600', color: '#0f172a', marginTop: 2 },
  desc: { fontSize: 13, color: '#475569', marginTop: 4 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 30 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 14, padding: 18, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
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
