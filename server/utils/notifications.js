const { getPool } = require('../db');

async function createNotification({ userId, type = 'general', title, message, referenceId = null }, conn = null) {
  if (!userId) return;
  const executor = conn || getPool();
  await executor.query(
    `INSERT INTO notifications (user_id, type, title, message, reference_id, is_read)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [userId, type, title, message, referenceId]
  );
}

async function broadcastNotification({ type = 'announcement', title, message, referenceId = null, excludeUserId = null }, conn = null) {
  const executor = conn || getPool();
  let query = 'SELECT id FROM users WHERE is_active = 1';
  const params = [];
  if (excludeUserId) {
    query += ' AND id != ?';
    params.push(excludeUserId);
  }
  const [users] = await executor.query(query, params);
  if (users.length === 0) return;

  const values = users.map((u) => [u.id, type, title, message, referenceId, 0]);
  await executor.query(
    `INSERT INTO notifications (user_id, type, title, message, reference_id, is_read) VALUES ?`,
    [values]
  );
}

module.exports = { createNotification, broadcastNotification };
