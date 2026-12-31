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

export default function MyTaskScreen() {
  const [tab, setTab] = useState('assigned_to_me');
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [project, setProject] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [description, setDescription] = useState('');

  const loadTasks = useCallback(async (activeTab) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/tasks/my?tab=${activeTab}`);
      setTasks(res || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTasks(tab);
  }, [tab, loadTasks]);

  useEffect(() => {
    apiFetch('/employees/user-options')
      .then((res) => setUsers(res || []))
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!assignedTo || !project.trim() || !taskTitle.trim()) {
      Alert.alert('Validation', 'Assign To, Project, and Task are required.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          assigned_to_user_id: Number(assignedTo),
          due_date: dueDate.trim() || null,
          project: project.trim(),
          task_title: taskTitle.trim(),
          description: description.trim() || null,
        }),
      });
      setShowModal(false);
      setAssignedTo('');
      setDueDate('');
      setProject('');
      setTaskTitle('');
      setDescription('');
      loadTasks(tab);
      Alert.alert('Task Added', 'Task created and assignee notified.');
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add task.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      await apiFetch(`/tasks/${task.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      loadTasks(tab);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to update status.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add Task</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'assigned_to_me' && styles.tabActive]}
          onPress={() => setTab('assigned_to_me')}
        >
          <Text style={[styles.tabText, tab === 'assigned_to_me' && styles.tabTextActive]}>
            Assigned to Me
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'assigned_by_me' && styles.tabActive]}
          onPress={() => setTab('assigned_by_me')}
        >
          <Text style={[styles.tabText, tab === 'assigned_by_me' && styles.tabTextActive]}>
            Assigned by Me
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadTasks(tab);
            }}
          />
        }
      >
        {loading ? (
          <ActivityIndicator style={{ marginTop: 30 }} color="#4f46e5" />
        ) : tasks.length === 0 ? (
          <Text style={styles.emptyText}>No tasks found.</Text>
        ) : (
          tasks.map((t) => {
            const done = t.status === 'Completed';
            return (
              <View key={t.id} style={styles.taskCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.projectBadge}>{t.project}</Text>
                  <Text
                    style={[
                      styles.statusBadge,
                      { color: done ? '#15803d' : '#b45309', backgroundColor: done ? '#dcfce7' : '#fef3c7' },
                    ]}
                  >
                    {t.status}
                  </Text>
                </View>
                <Text style={styles.taskTitle}>{t.task_title}</Text>
                {t.description ? <Text style={styles.taskDesc}>{t.description}</Text> : null}
                <Text style={styles.metaText}>
                  {tab === 'assigned_to_me'
                    ? `By: ${t.assigned_by_name}`
                    : `To: ${t.assigned_to_name}`}
                  {t.due_date ? ` · Due: ${t.due_date}` : ''}
                </Text>
                <TouchableOpacity
                  style={[styles.statusBtn, { backgroundColor: done ? '#e2e8f0' : '#4f46e5' }]}
                  onPress={() => toggleStatus(t)}
                >
                  <Text style={{ color: done ? '#334155' : '#fff', fontWeight: '600', fontSize: 13 }}>
                    {done ? 'Mark Pending' : 'Mark Completed'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalCard}>
            <Text style={styles.modalTitle}>Add New Task</Text>

            <Text style={styles.label}>Assign To *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              {users.map((u) => {
                const selected = String(assignedTo) === String(u.user_id);
                return (
                  <TouchableOpacity
                    key={u.user_id}
                    style={[styles.userChip, selected && styles.userChipActive]}
                    onPress={() => setAssignedTo(String(u.user_id))}
                  >
                    <Text style={{ color: selected ? '#fff' : '#334155', fontSize: 12.5, fontWeight: '600' }}>
                      {u.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Due Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="2027-01-15"
              value={dueDate}
              onChangeText={setDueDate}
            />
            <Text style={styles.label}>Project *</Text>
            <TextInput
              style={styles.input}
              placeholder="Project name"
              value={project}
              onChangeText={setProject}
            />
            <Text style={styles.label}>Task *</Text>
            <TextInput
              style={styles.input}
              placeholder="Task title"
              value={taskTitle}
              onChangeText={setTaskTitle}
            />
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
              placeholder="Task details..."
              multiline
              value={description}
              onChangeText={setDescription}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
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
                  {saving ? 'Saving...' : 'Save Task'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6fa' },
  topBar: { padding: 14, paddingBottom: 0 },
  addBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 14.5 },
  tabsRow: {
    flexDirection: 'row',
    margin: 14,
    marginBottom: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    padding: 3,
  },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: '#fff' },
  tabText: { fontSize: 13.5, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#4f46e5' },
  content: { padding: 14, paddingTop: 8, paddingBottom: 30 },
  taskCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e9f2',
    marginBottom: 12,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  projectBadge: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4f46e5',
    backgroundColor: '#eef2ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadge: { fontSize: 11.5, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  taskTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  taskDesc: { fontSize: 13, color: '#475569', marginTop: 3 },
  metaText: { fontSize: 12, color: '#64748b', marginTop: 8 },
  statusBtn: {
    marginTop: 10,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 30 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 14, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 10 },
  label: { fontSize: 12.5, fontWeight: '600', color: '#475569', marginBottom: 4, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: '#f8fafc',
  },
  userChip: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: '#f8fafc',
  },
  userChipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  modalBtn: { flex: 1, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
