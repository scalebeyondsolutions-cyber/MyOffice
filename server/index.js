const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const appSettingsRoutes = require('./routes/appSettings');
const menusRoutes = require('./routes/menus');
const rolesRoutes = require('./routes/roles');
const masterDataRoutes = require('./routes/masterData');
const usersRoutes = require('./routes/users');
const holidaysRoutes = require('./routes/holidays');
const eventsRoutes = require('./routes/events');
const employeesRoutes = require('./routes/employees');
const attendanceRoutes = require('./routes/attendance');
const tasksRoutes = require('./routes/tasks');
const workStatusRoutes = require('./routes/workStatus');
const notificationsRoutes = require('./routes/notifications');
const messagesRoutes = require('./routes/messages');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'MyOffice API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/app-settings', appSettingsRoutes);
app.use('/api/menus', menusRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/master-data', masterDataRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/holidays', holidaysRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/employees', employeesRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/work-status', workStatusRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/messages', messagesRoutes);

// Global error handler
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Uploaded file is too large (max 5 MB)' });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  const PORT = Number(process.env.PORT || 5000);
  app.listen(PORT, () => {
    console.log(`MyOffice API server running on http://localhost:${PORT}`);
  });
}

module.exports = { app };
