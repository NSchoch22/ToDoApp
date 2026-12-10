const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const express = require('express');
const db = require('./db');

const router = express.Router();

const COOKIE = 'session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function startSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)'
  ).run(token, userId, Date.now() + SESSION_MS);
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_MS,
  });
}

// Middleware: runs before a route and works out who is asking
function requireAuth(req, res, next) {
  const token = req.cookies[COOKIE];
  if (!token) return res.sendStatus(401);

  const row = db.prepare(`
    SELECT u.id, u.email, s.expires_at
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(token);

  if (!row || row.expires_at < Date.now()) {
    if (row) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return res.sendStatus(401);
  }

  req.user = { id: row.id, email: row.email };
  next();
}

router.post('/signup', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: 'Password must be 8 to 72 characters.' });
  }
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }

  const hash = await bcrypt.hash(password, 12);
  const info = db.prepare(
    'INSERT INTO users (email, password_hash) VALUES (?, ?)'
  ).run(email, hash);

  const id = Number(info.lastInsertRowid);
  startSession(res, id);
  res.status(201).json({ id, email });
});

router.post('/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = db.prepare(
    'SELECT id, email, password_hash FROM users WHERE email = ?'
  ).get(email);

  const ok = user && user.password_hash &&
    (await bcrypt.compare(password, user.password_hash));
  if (!ok) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  startSession(res, user.id);
  res.json({ id: user.id, email: user.email });
});

router.post('/logout', (req, res) => {
  const token = req.cookies[COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.clearCookie(COOKIE);
  res.sendStatus(204);
});

router.get('/me', requireAuth, (req, res) => {
  res.json(req.user);
});

module.exports = { router, requireAuth };