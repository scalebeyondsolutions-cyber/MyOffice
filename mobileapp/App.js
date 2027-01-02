import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

// Loaded from mobileapp/.env (EXPO_PUBLIC_API_URL).
// Use your deployed Vercel URL or PC LAN IP for Expo Go testing.
const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';
const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME || 'MyOffice Mobile';

const MOBILE_MENUS = [
  'My Task',
  'My Attendance',
  'My Work Status',
  'Permission',
  'Leave Request',
  'Notifications',
  'Company Calendar',
  'Salary Slip',
];

export default function App() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState(null);

  // Bottom tabs: 'menu' | 'message' | 'profile'
  const [activeTab, setActiveTab] = useState('menu');
  const [activeScreen, setActiveScreen] = useState(null);

  // Screen states
  const [todayAtt, setTodayAtt] = useState(null);
  const [myAttendance, setMyAttendance] = useState([]);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const [taskTab, setTaskTab] = useState('assignedToMe');
  const [assignedToMe, setAssignedToMe] = useState([]);
  const [assignedByMe, setAssignedByMe] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskForm, setTaskForm] = useState({ assigned_to_employee_id: '', due_date: '', project: '', title: '', description: '' });

  const [workStatus, setWorkStatus] = useState([]);
  const [showAddWS, setShowAddWS] = useState(false);
  const [wsForm, setWsForm] = useState({ work_date: new Date().toISOString().slice(0, 10), project: '', work_done: '', description: '' });

  const [notifications, setNotifications] = useState([]);
  const [calendarData, setCalendarData] = useState({ holidays: [], events: [], meetings: [] });

  // WhatsApp-style Chat state
  const [chatThreads, setChatThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatDraft, setChatDraft] = useState('');
  const [showAddChat, setShowAddChat] = useState(false);
  const [chatUsers, setChatUsers] = useState([]);

  const api = async (path, options = {}) => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: session?.token ? `Bearer ${session.token}` : '',
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
  };

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      Alert.alert('Validation', 'Please enter username and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      setSession(data);
      setActiveTab('menu');
      setActiveScreen(null);
    } catch (err) {
      Alert.alert('Login Failed', err.message || 'Unable to connect to MyOffice API.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setSession(null);
    setActiveScreen(null);
    setPassword('');
  };

  const loadAttendance = async (m = month) => {
    try {
      const res = await api(`/company/my-attendance?month=${m}`);
      setMyAttendance(res.data || []);
      setTodayAtt(res.today || null);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const loadTasks = async () => {
    try {
      const [tRes, eRes] = await Promise.all([api('/company/my-tasks'), api('/company/employees-list')]);
      setAssignedToMe(tRes.assignedToMe || []);
      setAssignedByMe(tRes.assignedByMe || []);
      setEmployees(eRes.data || []);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const loadWorkStatus = async () => {
    try {
      const res = await api('/company/my-work-status');
      setWorkStatus(res.data || []);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const loadNotifications = async () => {
    try {
      const res = await api('/company/notifications');
      setNotifications(res.data || []);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const loadCalendar = async (m = month) => {
    try {
      const res = await api(`/company/calendar?month=${m}`);
      setCalendarData(res);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const loadChatThreads = async () => {
    try {
      const res = await api('/company/chat/threads');
      setChatThreads(res.data || []);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const loadChatMessages = async (threadId) => {
    try {
      const res = await api(`/company/chat/threads/${threadId}/messages`);
      setChatMessages(res.data || []);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const openAddChat = async () => {
    try {
      const res = await api('/company/chat/users');
      setChatUsers(res.data || []);
      setShowAddChat(true);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const startMobileChat = async (recipientUserId) => {
    try {
      const res = await api('/company/chat/threads', {
        method: 'POST',
        body: JSON.stringify({ recipient_user_id: recipientUserId }),
      });
      setShowAddChat(false);
      const tRes = await api('/company/chat/threads');
      setChatThreads(tRes.data || []);
      const found = (tRes.data || []).find((t) => t.id === res.id);
      if (found) setActiveThread(found);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const sendMobileMessage = async () => {
    if (!chatDraft.trim() || !activeThread) return;
    try {
      await api(`/company/chat/threads/${activeThread.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: chatDraft }),
      });
      setChatDraft('');
      loadChatMessages(activeThread.id);
      loadChatThreads();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  useEffect(() => {
    if (!session) return;
    if (activeTab === 'message' && !activeScreen) loadChatThreads();
  }, [session, activeTab, activeScreen]);

  useEffect(() => {
    if (session && activeThread) loadChatMessages(activeThread.id);
  }, [session, activeThread]);

  useEffect(() => {
    if (!session) return;
    if (activeScreen === 'My Attendance') loadAttendance(month);
    if (activeScreen === 'My Task') loadTasks();
    if (activeScreen === 'My Work Status') loadWorkStatus();
    if (activeScreen === 'Notifications') loadNotifications();
    if (activeScreen === 'Company Calendar') loadCalendar(month);
  }, [session, activeScreen, month]);

  const handleCheckIn = async () => {
    try {
      const res = await api('/company/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ mode: 'Mobile App' }),
      });
      Alert.alert('Checked In', res.message);
      loadAttendance(month);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleCheckOut = async () => {
    try {
      const res = await api('/company/attendance/check-out', {
        method: 'POST',
        body: JSON.stringify({ mode: 'Mobile App' }),
      });
      Alert.alert('Checked Out', res.message);
      loadAttendance(month);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleAddTask = async () => {
    try {
      await api('/company/tasks', { method: 'POST', body: JSON.stringify(taskForm) });
      setShowAddTask(false);
      setTaskForm({ assigned_to_employee_id: '', due_date: '', project: '', title: '', description: '' });
      loadTasks();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleCompleteTask = async (id) => {
    try {
      await api(`/company/tasks/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Completed' }),
      });
      loadTasks();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleAddWorkStatus = async () => {
    try {
      await api('/company/my-work-status', { method: 'POST', body: JSON.stringify(wsForm) });
      setShowAddWS(false);
      setWsForm({ work_date: new Date().toISOString().slice(0, 10), project: '', work_done: '', description: '' });
      loadWorkStatus();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  if (!session) {
    return (
      <SafeAreaView style={styles.loginContainer}>
        <StatusBar style="light" />
        <View style={styles.loginCard}>
          <Text style={styles.brandTitle}>{APP_NAME}</Text>
          <Text style={styles.brandSubtitle}>Same API &amp; TiDB Database</Text>

          <Text style={styles.label}>Username or Email</Text>
          <TextInput
            style={styles.input}
            placeholder="admin.companycode"
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Sign In</Text>}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const renderScreenContent = () => {
    if (activeScreen === 'My Attendance') {
      return (
        <ScrollView style={styles.contentPad}>
          <View style={styles.rowGap}>
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]} onPress={handleCheckIn}>
              <Text style={styles.primaryBtnText}>Check In</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={handleCheckOut}>
              <Text style={styles.secondaryBtnText}>Check Out</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            style={[styles.input, { marginTop: 12 }]}
            value={month}
            onChangeText={setMonth}
            placeholder="YYYY-MM"
          />
          {myAttendance.map((r) => (
            <View style={styles.listCard} key={r.date}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{r.date}</Text>
                <Text style={styles.badgeText}>{r.status}</Text>
              </View>
              <Text style={styles.cardMeta}>In: {r.in_time}  |  Out: {r.out_time}</Text>
              <Text style={styles.cardMeta}>Remark: {r.remark}</Text>
            </View>
          ))}
        </ScrollView>
      );
    }

    if (activeScreen === 'My Task') {
      const list = taskTab === 'assignedToMe' ? assignedToMe : assignedByMe;
      return (
        <ScrollView style={styles.contentPad}>
          <View style={styles.rowBetween}>
            <View style={styles.rowGap}>
              <TouchableOpacity
                style={[styles.tabPill, taskTab === 'assignedToMe' && styles.tabPillActive]}
                onPress={() => setTaskTab('assignedToMe')}
              >
                <Text style={[styles.tabPillText, taskTab === 'assignedToMe' && styles.tabPillTextActive]}>
                  Assigned to Me
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabPill, taskTab === 'assignedByMe' && styles.tabPillActive]}
                onPress={() => setTaskTab('assignedByMe')}
              >
                <Text style={[styles.tabPillText, taskTab === 'assignedByMe' && styles.tabPillTextActive]}>
                  Assigned by Me
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.smallPrimaryBtn} onPress={() => setShowAddTask(true)}>
              <Text style={styles.primaryBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>

          {list.map((t) => (
            <View style={styles.listCard} key={t.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{t.title}</Text>
                <Text style={styles.badgeText}>{t.status}</Text>
              </View>
              {t.project ? <Text style={styles.cardAccent}>Project: {t.project}</Text> : null}
              {t.description ? <Text style={styles.cardMeta}>{t.description}</Text> : null}
              <Text style={styles.cardMeta}>Due: {t.due_date || '—'}</Text>
              {taskTab === 'assignedToMe' && t.status === 'Pending' && (
                <TouchableOpacity style={[styles.smallPrimaryBtn, { marginTop: 8, alignSelf: 'flex-start' }]} onPress={() => handleCompleteTask(t.id)}>
                  <Text style={styles.primaryBtnText}>Mark Completed</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}

          <Modal visible={showAddTask} animationType="slide" transparent>
            <View style={styles.modalBackdrop}>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Add Task</Text>
                <Text style={styles.label}>Assign To (Employee ID #)</Text>
                <ScrollView horizontal style={{ marginBottom: 10 }}>
                  {employees.map((e) => (
                    <TouchableOpacity
                      key={e.id}
                      style={[styles.tabPill, String(taskForm.assigned_to_employee_id) === String(e.id) && styles.tabPillActive, { marginRight: 6 }]}
                      onPress={() => setTaskForm({ ...taskForm, assigned_to_employee_id: e.id })}
                    >
                      <Text style={String(taskForm.assigned_to_employee_id) === String(e.id) ? styles.tabPillTextActive : styles.tabPillText}>
                        {e.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TextInput style={styles.input} placeholder="Due Date (YYYY-MM-DD)" value={taskForm.due_date} onChangeText={(v) => setTaskForm({ ...taskForm, due_date: v })} />
                <TextInput style={styles.input} placeholder="Project" value={taskForm.project} onChangeText={(v) => setTaskForm({ ...taskForm, project: v })} />
                <TextInput style={styles.input} placeholder="Task Title" value={taskForm.title} onChangeText={(v) => setTaskForm({ ...taskForm, title: v })} />
                <TextInput style={styles.input} placeholder="Description" value={taskForm.description} onChangeText={(v) => setTaskForm({ ...taskForm, description: v })} />
                <View style={styles.rowGap}>
                  <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={() => setShowAddTask(false)}>
                    <Text style={styles.secondaryBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]} onPress={handleAddTask}>
                    <Text style={styles.primaryBtnText}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </ScrollView>
      );
    }

    if (activeScreen === 'My Work Status') {
      return (
        <ScrollView style={styles.contentPad}>
          <TouchableOpacity style={[styles.primaryBtn, { marginBottom: 12 }]} onPress={() => setShowAddWS(true)}>
            <Text style={styles.primaryBtnText}>+ Add Work Status</Text>
          </TouchableOpacity>
          {workStatus.map((w) => (
            <View style={styles.listCard} key={w.id}>
              <Text style={styles.cardTitle}>{w.work_done}</Text>
              <Text style={styles.cardAccent}>{w.work_date} • {w.project || 'General'}</Text>
              {w.description ? <Text style={styles.cardMeta}>{w.description}</Text> : null}
            </View>
          ))}
          <Modal visible={showAddWS} animationType="slide" transparent>
            <View style={styles.modalBackdrop}>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Add Work Status</Text>
                <TextInput style={styles.input} placeholder="Date (YYYY-MM-DD)" value={wsForm.work_date} onChangeText={(v) => setWsForm({ ...wsForm, work_date: v })} />
                <TextInput style={styles.input} placeholder="Project" value={wsForm.project} onChangeText={(v) => setWsForm({ ...wsForm, project: v })} />
                <TextInput style={styles.input} placeholder="Work Done" value={wsForm.work_done} onChangeText={(v) => setWsForm({ ...wsForm, work_done: v })} />
                <TextInput style={styles.input} placeholder="Description" value={wsForm.description} onChangeText={(v) => setWsForm({ ...wsForm, description: v })} />
                <View style={styles.rowGap}>
                  <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={() => setShowAddWS(false)}>
                    <Text style={styles.secondaryBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]} onPress={handleAddWorkStatus}>
                    <Text style={styles.primaryBtnText}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </ScrollView>
      );
    }

    if (activeScreen === 'Notifications') {
      return (
        <ScrollView style={styles.contentPad}>
          {notifications.length === 0 ? (
            <View style={styles.listCard}><Text style={styles.cardMeta}>No notifications yet.</Text></View>
          ) : (
            notifications.map((n) => (
              <View style={[styles.listCard, !n.is_read && { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]} key={n.id}>
                <Text style={styles.cardTitle}>{n.title}</Text>
                <Text style={styles.cardMeta}>{n.message}</Text>
                <Text style={styles.cardAccent}>{n.type} • {String(n.created_at || '').slice(0, 10)}</Text>
              </View>
            ))
          )}
        </ScrollView>
      );
    }

    if (activeScreen === 'Company Calendar') {
      return (
        <ScrollView style={styles.contentPad}>
          <TextInput style={styles.input} value={month} onChangeText={setMonth} placeholder="YYYY-MM" />
          <Text style={styles.sectionTitle}>Holidays</Text>
          {(calendarData.holidays || []).map((h) => (
            <View style={styles.listCard} key={`h-${h.id}`}>
              <Text style={[styles.cardTitle, { color: '#dc2626' }]}>{h.title}</Text>
              <Text style={styles.cardMeta}>{h.date}</Text>
            </View>
          ))}
          <Text style={styles.sectionTitle}>Events</Text>
          {(calendarData.events || []).map((e) => (
            <View style={styles.listCard} key={`e-${e.id}`}>
              <Text style={[styles.cardTitle, { color: '#2563eb' }]}>{e.title}</Text>
              <Text style={styles.cardMeta}>{e.start_date} to {e.end_date}</Text>
            </View>
          ))}
          <Text style={styles.sectionTitle}>Meetings</Text>
          {(calendarData.meetings || []).map((m) => (
            <View style={styles.listCard} key={`m-${m.id}`}>
              <Text style={[styles.cardTitle, { color: '#16a34a' }]}>{m.title}</Text>
              <Text style={styles.cardMeta}>{m.date} {m.meeting_time}</Text>
            </View>
          ))}
        </ScrollView>
      );
    }

    return (
      <View style={styles.placeholderBox}>
        <Text style={styles.cardTitle}>{activeScreen}</Text>
        <Text style={styles.cardMeta}>This screen is wired to your MyOffice mobile app and ready for detailed features.</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        {activeScreen ? (
          <TouchableOpacity onPress={() => setActiveScreen(null)}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
        ) : (
          <View>
            <Text style={styles.headerTitle}>
              {session.appSettings?.company_name || session.company?.name || 'MyOffice'}
            </Text>
            <Text style={styles.headerSub}>
              {session.user?.full_name} • {session.user?.role_name}
            </Text>
          </View>
        )}
        {activeScreen ? <Text style={styles.headerTitle}>{activeScreen}</Text> : null}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }}>
        {activeScreen ? (
          renderScreenContent()
        ) : activeTab === 'menu' ? (
          <ScrollView>
            <View style={styles.checkCard}>
              <Text style={styles.cardTitle}>Today&apos;s Attendance</Text>
              <Text style={styles.cardMeta}>
                {todayAtt ? `In: ${todayAtt.in_time} | Out: ${todayAtt.out_time} | ${todayAtt.remark}` : 'Ready to check in'}
              </Text>
              <View style={[styles.rowGap, { marginTop: 10 }]}>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]} onPress={handleCheckIn}>
                  <Text style={styles.primaryBtnText}>Check In</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={handleCheckOut}>
                  <Text style={styles.secondaryBtnText}>Check Out</Text>
                </TouchableOpacity>
              </View>
            </View>

            <FlatList
              data={MOBILE_MENUS}
              keyExtractor={(item) => item}
              numColumns={2}
              scrollEnabled={false}
              contentContainerStyle={styles.grid}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.tile} onPress={() => setActiveScreen(item)}>
                  <View style={styles.tileBadge}>
                    <Text style={styles.tileBadgeText}>{item[0]}</Text>
                  </View>
                  <Text style={styles.tileTitle}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </ScrollView>
        ) : activeTab === 'message' ? (
          activeThread ? (
            <View style={{ flex: 1 }}>
              <View style={[styles.header, { backgroundColor: '#eff6ff' }]}>
                <TouchableOpacity onPress={() => setActiveThread(null)}>
                  <Text style={styles.backText}>← Chats</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{activeThread.display_name}</Text>
                <View style={{ width: 48 }} />
              </View>
              <ScrollView style={{ flex: 1, padding: 12 }}>
                {chatMessages.map((m) => {
                  const mine = m.sender_user_id === session.user?.id;
                  return (
                    <View
                      key={m.id}
                      style={[
                        styles.listCard,
                        {
                          alignSelf: mine ? 'flex-end' : 'flex-start',
                          maxWidth: '80%',
                          backgroundColor: mine ? '#dcf8c6' : '#fff',
                        },
                      ]}
                    >
                      {!mine && activeThread.is_group ? (
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563eb' }}>{m.sender_name}</Text>
                      ) : null}
                      <Text style={{ fontSize: 13.5, color: '#0f172a' }}>{m.body}</Text>
                      <Text style={{ fontSize: 10, color: '#64748b', marginTop: 2, textAlign: 'right' }}>
                        {String(m.created_at || '').slice(11, 16)}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
              <View style={[styles.rowGap, { padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e2e8f0' }]}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Type a message..."
                  value={chatDraft}
                  onChangeText={setChatDraft}
                />
                <TouchableOpacity style={[styles.smallPrimaryBtn, { justifyContent: 'center' }]} onPress={sendMobileMessage}>
                  <Text style={styles.primaryBtnText}>Send</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={{ flex: 1 }}>
              <ScrollView style={styles.contentPad}>
                {chatThreads.length === 0 ? (
                  <View style={styles.listCard}><Text style={styles.cardMeta}>No chats started yet.</Text></View>
                ) : (
                  chatThreads.map((t) => (
                    <TouchableOpacity style={styles.listCard} key={t.id} onPress={() => setActiveThread(t)}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>{t.display_name}</Text>
                        {t.is_group ? <Text style={styles.badgeText}>Group</Text> : null}
                      </View>
                      <Text style={styles.cardMeta}>{t.last_message || 'No messages yet'}</Text>
                    </TouchableOpacity>
                  ))
                )}
                <TouchableOpacity style={[styles.primaryBtn, { marginTop: 6 }]} onPress={openAddChat}>
                  <Text style={styles.primaryBtnText}>+ Add Chat</Text>
                </TouchableOpacity>
              </ScrollView>
              <Modal visible={showAddChat} animationType="slide" transparent>
                <View style={styles.modalBackdrop}>
                  <View style={styles.modalCard}>
                    <Text style={styles.modalTitle}>Add Chat</Text>
                    <ScrollView style={{ maxHeight: 280 }}>
                      {chatUsers.map((u) => (
                        <TouchableOpacity
                          key={u.id}
                          style={styles.listCard}
                          onPress={() => startMobileChat(u.id)}
                        >
                          <Text style={styles.cardTitle}>{u.full_name || u.username}</Text>
                          <Text style={styles.cardMeta}>{u.email || u.username}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    <TouchableOpacity style={[styles.secondaryBtn, { marginTop: 10 }]} onPress={() => setShowAddChat(false)}>
                      <Text style={styles.secondaryBtnText}>Close</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Modal>
            </View>
          )
        ) : (
          <View style={styles.placeholderBox}>
            <Text style={styles.cardTitle}>{session.user?.full_name}</Text>
            <Text style={styles.cardMeta}>Username: {session.user?.username}</Text>
            <Text style={styles.cardMeta}>Role: {session.user?.role_name}</Text>
            <Text style={styles.cardMeta}>Email: {session.user?.email || '—'}</Text>
            <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16, width: '100%', backgroundColor: '#dc2626' }]} onPress={handleLogout}>
              <Text style={styles.primaryBtnText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Bottom Tabs: Menu, Message, Profile */}
      <View style={styles.bottomBar}>
        {[
          { key: 'menu', label: 'Menu' },
          { key: 'message', label: 'Message' },
          { key: 'profile', label: 'Profile' },
        ].map((tab) => {
          const active = activeTab === tab.key && !activeScreen;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.bottomTab}
              onPress={() => {
                setActiveScreen(null);
                setActiveTab(tab.key);
              }}
            >
              <Text style={[styles.bottomTabText, active && styles.bottomTabTextActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loginContainer: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', padding: 20 },
  loginCard: { backgroundColor: '#fff', borderRadius: 16, padding: 24 },
  brandTitle: { fontSize: 24, fontWeight: '700', color: '#0f172a' },
  brandSubtitle: { fontSize: 13, color: '#64748b', marginTop: 4, marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12, fontSize: 14, backgroundColor: '#fff' },
  primaryBtn: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 11, alignItems: 'center', marginTop: 6 },
  smallPrimaryBtn: { backgroundColor: '#2563eb', borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '600', fontSize: 13.5 },
  secondaryBtn: { backgroundColor: '#f1f5f9', borderRadius: 10, paddingVertical: 11, alignItems: 'center', borderWidth: 1, borderColor: '#cbd5e1' },
  secondaryBtnText: { color: '#0f172a', fontWeight: '600', fontSize: 13.5 },
  container: { flex: 1, backgroundColor: '#f4f6fb' },
  header: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  headerSub: { fontSize: 11.5, color: '#64748b' },
  backText: { color: '#2563eb', fontWeight: '600', fontSize: 14 },
  logoutBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#fef2f2' },
  logoutText: { color: '#dc2626', fontWeight: '600', fontSize: 12 },
  checkCard: { margin: 14, marginBottom: 4, backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e2e8f0' },
  grid: { padding: 8 },
  tile: { flex: 1, margin: 6, backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', minHeight: 92, justifyContent: 'space-between' },
  tileBadge: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center' },
  tileBadgeText: { color: '#2563eb', fontWeight: '700', fontSize: 14 },
  tileTitle: { fontSize: 13, fontWeight: '600', color: '#0f172a', marginTop: 8 },
  contentPad: { padding: 14 },
  listCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 10 },
  cardTitle: { fontSize: 14.5, fontWeight: '700', color: '#0f172a' },
  cardAccent: { fontSize: 12, fontWeight: '600', color: '#2563eb', marginTop: 3 },
  cardMeta: { fontSize: 12.5, color: '#64748b', marginTop: 3 },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#2563eb', backgroundColor: '#eff6ff', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  rowGap: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  tabPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: '#e2e8f0' },
  tabPillActive: { backgroundColor: '#2563eb' },
  tabPillText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  tabPillTextActive: { color: '#fff' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a', marginTop: 10, marginBottom: 6 },
  placeholderBox: { margin: 18, padding: 22, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#fff', borderRadius: 14, padding: 18 },
  modalTitle: { fontSize: 17, fontWeight: '700', marginBottom: 12, color: '#0f172a' },
  bottomBar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingVertical: 10 },
  bottomTab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  bottomTabText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  bottomTabTextActive: { color: '#2563eb' },
});
