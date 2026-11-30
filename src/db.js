// Banco de dados SQLite embutido no Node (sem instalar nada extra).
const path = require('path');
const fs = require('fs');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

// Na internet (Render grátis, sem disco permanente) os dados ficam no Turso (grátis).
// No seu computador, ficam no arquivo data/plena.db.
let db;
const REMOTE = !!process.env.TURSO_DATABASE_URL;
if (REMOTE) {
  const Database = require('libsql');
  db = new Database(path.join(DATA_DIR, 'replica.db'), {
    syncUrl: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN
  });
  db.sync();
  setInterval(() => { try { db.sync(); } catch (e) { console.error('sync:', e.message); } }, 30000).unref();
} else {
  const { DatabaseSync } = require('node:sqlite');
  db = new DatabaseSync(path.join(DATA_DIR, 'plena.db'));
  db.exec('PRAGMA journal_mode = WAL;');
}
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  phone TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  last_login TEXT
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,          -- 'curso' ou 'mentoria'
  name TEXT NOT NULL,
  description TEXT,
  price_text TEXT,
  hotmart_ids TEXT DEFAULT '',        -- IDs separados por vírgula
  eduzz_ids TEXT DEFAULT '',
  hotmart_checkout TEXT DEFAULT '',
  eduzz_checkout TEXT DEFAULT '',
  grants TEXT DEFAULT 'curso'          -- acessos liberados: 'curso' ou 'curso,mentoria'
);
CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access TEXT NOT NULL,               -- 'curso' | 'mentoria'
  source TEXT NOT NULL,               -- 'hotmart' | 'eduzz' | 'manual'
  transaction_id TEXT,
  status TEXT NOT NULL DEFAULT 'ativo', -- 'ativo' | 'cancelado'
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_enr_user ON enrollments(user_id);
CREATE TABLE IF NOT EXISTS login_tokens (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER,                    -- NULL = sessão de admin
  is_admin INTEGER DEFAULT 0,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS modules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  letter TEXT,
  title TEXT NOT NULL,
  subtitle TEXT,
  position INTEGER DEFAULT 0,
  access TEXT DEFAULT 'curso'
);
CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  video_url TEXT DEFAULT '',
  body TEXT DEFAULT '',               -- texto da aula (parágrafos separados por linha em branco)
  exercises TEXT DEFAULT '[]',        -- JSON: [{name, how, seconds, safety}]
  task TEXT DEFAULT '',               -- tarefa da semana
  minutes INTEGER DEFAULT 8,
  is_free INTEGER DEFAULT 0,
  position INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  done_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, lesson_id)
);
CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, lesson_id)
);
CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pain INTEGER,          -- 0 a 10
  energy INTEGER,        -- 1 a 5
  balance INTEGER,       -- 1 a 5
  sleep INTEGER,         -- 1 a 5
  note TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS webhook_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT,
  event_key TEXT UNIQUE,
  event_name TEXT,
  email TEXT,
  product_id TEXT,
  result TEXT,
  payload TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
`);

const one = (sql, ...p) => db.prepare(sql).get(...p);
const all = (sql, ...p) => db.prepare(sql).all(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);

function getSetting(key, fallback = '') {
  const r = one('SELECT value FROM settings WHERE key = ?', key);
  return r ? r.value : fallback;
}
function setSetting(key, value) {
  run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value);
}

module.exports = { db, one, all, run, getSetting, setSetting };
