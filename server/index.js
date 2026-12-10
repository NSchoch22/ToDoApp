const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const db = require('./db');
const { router: authRouter, requireAuth } = require('./auth');

const app = express();
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(cookieParser());
app.use(express.json());
app.use('/api/auth', authRouter);

const USER_ID = 1; // hardcoded test account; replaced by real auth later

app.get('/api/lists', (req, res) => {
  res.json(db.prepare('SELECT * FROM lists WHERE user_id = ?').all(USER_ID));
});

const cleanPriority = (p) =>
  [0, 1, 2, 3].includes(Number(p)) ? Number(p) : 0;

app.post('/api/lists/:id/tasks', (req, res) => {
  const list = db.prepare('SELECT id FROM lists WHERE id = ? AND user_id = ?')
    .get(req.params.id, USER_ID);
  if (!list) return res.sendStatus(404);

  const due = /^\d{4}-\d{2}-\d{2}$/.test(req.body.due_date || '')
    ? req.body.due_date
    : null;

  const info = db.prepare(
    'INSERT INTO tasks (list_id, text, due_date, priority) VALUES (?, ?, ?, ?)'
  ).run(list.id, req.body.text, due, cleanPriority(req.body.priority));
  res.status(201).json({ id: info.lastInsertRowid });
});

app.get('/api/lists/:id/tasks', (req, res) => {
  res.json(db.prepare(`
    SELECT t.* FROM tasks t JOIN lists l ON l.id = t.list_id
    WHERE l.id = ? AND l.user_id = ?`).all(req.params.id, USER_ID));
});

app.post('/api/lists/:id/tasks', (req, res) => {
  const info = db.prepare('INSERT INTO tasks (list_id, text) VALUES (?, ?)')
    .run(req.params.id, req.body.text);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.patch('/api/tasks/:id', (req, res) => {
  const { is_done, text, due_date, priority } = req.body;

  if (text !== undefined) {
    const trimmed = String(text).trim();
    if (!trimmed) return res.sendStatus(400);
    db.prepare(`
      UPDATE tasks SET text = ?
      WHERE id = ? AND list_id IN (SELECT id FROM lists WHERE user_id = ?)
    `).run(trimmed, req.params.id, USER_ID);
  }

  if (is_done !== undefined) {
    db.prepare(`
      UPDATE tasks SET is_done = ?
      WHERE id = ? AND list_id IN (SELECT id FROM lists WHERE user_id = ?)
    `).run(is_done ? 1 : 0, req.params.id, USER_ID);
  }

  if (due_date !== undefined) {
    const due = /^\d{4}-\d{2}-\d{2}$/.test(due_date || '') ? due_date : null;
    db.prepare(`
      UPDATE tasks SET due_date = ?
      WHERE id = ? AND list_id IN (SELECT id FROM lists WHERE user_id = ?)
    `).run(due, req.params.id, USER_ID);
  }

  if (priority !== undefined) {
    db.prepare(`
      UPDATE tasks SET priority = ?
      WHERE id = ? AND list_id IN (SELECT id FROM lists WHERE user_id = ?)
    `).run(cleanPriority(priority), req.params.id, USER_ID);
  }

  res.sendStatus(204);
});

app.post('/api/lists/:id/reset', (req, res) => {
  db.prepare('UPDATE tasks SET is_done = 0 WHERE list_id = ?').run(req.params.id);
  res.sendStatus(204);
});

app.delete('/api/tasks/:id', (req, res) => {
  db.prepare(`
    DELETE FROM tasks
    WHERE id = ? AND list_id IN (SELECT id FROM lists WHERE user_id = ?)
  `).run(req.params.id, USER_ID);
  res.sendStatus(204);
});

app.delete('/api/lists/:id', (req, res) => {
  const list = db.prepare('SELECT id FROM lists WHERE id = ? AND user_id = ?')
    .get(req.params.id, USER_ID);
  if (!list) return res.sendStatus(404);
  db.prepare('DELETE FROM tasks WHERE list_id = ?').run(list.id);
  db.prepare('DELETE FROM lists WHERE id = ?').run(list.id);
  res.sendStatus(204);
});

app.delete('/api/lists/:id/completed', (req, res) => {
  db.prepare(`
    DELETE FROM tasks
    WHERE list_id = ? AND is_done = 1
      AND list_id IN (SELECT id FROM lists WHERE user_id = ?)
  `).run(req.params.id, USER_ID);
  res.sendStatus(204);
});

app.listen(3001, () => console.log('API on http://localhost:3001'));