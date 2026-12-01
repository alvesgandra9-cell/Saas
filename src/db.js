// Banco de dados. Na internet usa o Turso (grátis); no seu computador, o arquivo data/plena.db.
const path = require('path');
const fs = require('fs');
const { createClient } = require('@libsql/client');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
let url = (process.env.TURSO_DATABASE_URL || '').trim();
if (url) url = url.replace(/^libsql:\/\//, 'https://'); // conexão HTTP: mais estável em hospedagens grátis
else { fs.mkdirSync(DATA_DIR, { recursive: true }); url = 'file:' + path.join(DATA_DIR, 'plena.db'); }

const JWT = /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/;
let token = (process.env.TURSO_AUTH_TOKEN || '').trim();
const tokenVars = Object.keys(process.env).filter(k => JWT.test(String(process.env[k]).trim()));
if (!JWT.test(token) && tokenVars.length) token = process.env[tokenVars[0]].trim();
if (!url.startsWith('file:')) {
  console.log('[banco]', url, '| TURSO_AUTH_TOKEN:', (process.env.TURSO_AUTH_TOKEN || '').trim().length, 'caracteres',
    '| variáveis com formato de chave:', tokenVars.join(', ') || 'nenhuma', '| usando:', JWT.test(token) ? 'chave válida' : 'NENHUMA chave válida');
  const nomes = Object.keys(process.env).filter(k => /TURSO|HOTMART|EDUZZ|BASE_URL|ADMIN/.test(k)).map(k => `${k}(${String(process.env[k]).length})`);
  console.log('[banco] variáveis do app:', nomes.join(' '));
}
const client = createClient({ url, authToken: token || undefined });

const plain = (row, cols) => { if (!row) return row; const o = {}; cols.forEach((c, i) => { o[c] = row[i]; }); return o; };
async function exec(sql, params) { return client.execute({ sql, args: params.map(v => v === undefined ? null : v) }); }
async function one(sql, ...p) { const r = await exec(sql, p); return r.rows[0] ? plain(r.rows[0], r.columns) : undefined; }
async function all(sql, ...p) { const r = await exec(sql, p); return r.rows.map(row => plain(row, r.columns)); }
async function run(sql, ...p) { const r = await exec(sql, p); return { changes: r.rowsAffected, lastInsertRowid: Number(r.lastInsertRowid || 0) }; }

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT, phone TEXT,
  created_at TEXT DEFAULT (datetime('now')), last_login TEXT);
CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, description TEXT,
  price_text TEXT, hotmart_ids TEXT DEFAULT '', eduzz_ids TEXT DEFAULT '', hotmart_checkout TEXT DEFAULT '', eduzz_checkout TEXT DEFAULT '',
  grants TEXT DEFAULT 'curso');
CREATE TABLE IF NOT EXISTS enrollments (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access TEXT NOT NULL, source TEXT NOT NULL, transaction_id TEXT, status TEXT NOT NULL DEFAULT 'ativo',
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_enr_user ON enrollments(user_id);
CREATE TABLE IF NOT EXISTS login_tokens (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL, used INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER, is_admin INTEGER DEFAULT 0, expires_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS modules (id INTEGER PRIMARY KEY AUTOINCREMENT, letter TEXT, title TEXT NOT NULL, subtitle TEXT,
  position INTEGER DEFAULT 0, access TEXT DEFAULT 'curso');
CREATE TABLE IF NOT EXISTS lessons (id INTEGER PRIMARY KEY AUTOINCREMENT, module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL, video_url TEXT DEFAULT '', body TEXT DEFAULT '', exercises TEXT DEFAULT '[]', task TEXT DEFAULT '',
  minutes INTEGER DEFAULT 8, is_free INTEGER DEFAULT 0, position INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS progress (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE, done_at TEXT DEFAULT (datetime('now')), PRIMARY KEY (user_id, lesson_id));
CREATE TABLE IF NOT EXISTS favorites (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE, PRIMARY KEY (user_id, lesson_id));
CREATE TABLE IF NOT EXISTS checkins (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pain INTEGER, energy INTEGER, balance INTEGER, sleep INTEGER, note TEXT, created_at TEXT DEFAULT (datetime('now','localtime')));
CREATE TABLE IF NOT EXISTS webhook_events (id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT, event_key TEXT UNIQUE, event_name TEXT,
  email TEXT, product_id TEXT, result TEXT, payload TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
`;

// Ajustes ficam em memória para as telas lerem sem esperar o banco.
const settingsCache = new Map();
function getSetting(key, fallback = '') { return settingsCache.has(key) ? settingsCache.get(key) : fallback; }
async function setSetting(key, value) {
  await run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value);
  settingsCache.set(key, value);
}

async function init() {
  for (const sql of SCHEMA.split(';').map(x => x.trim()).filter(Boolean)) await client.execute(sql);
  for (const r of await all('SELECT key, value FROM settings')) settingsCache.set(r.key, r.value);
}

module.exports = { client, one, all, run, getSetting, setSetting, init };
