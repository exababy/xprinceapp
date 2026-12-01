import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');
export const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(here, '../data');
export const MEDIA_DIR = path.join(DATA_DIR, 'media');
export const SHOTS_DIR = path.join(DATA_DIR, 'shots');
for (const d of [DATA_DIR, MEDIA_DIR, SHOTS_DIR]) fs.mkdirSync(d, { recursive: true });

// JWT anahtarı: ortam değişkeni yoksa bir kez üretilir ve veri klasöründe saklanır
const secretFile = path.join(DATA_DIR, 'secret.key');
if (!process.env.JWT_SECRET && !fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
export const JWT_SECRET = process.env.JWT_SECRET || fs.readFileSync(secretFile, 'utf8').trim();

export const db = new DatabaseSync(path.join(DATA_DIR, 'signage.db'));
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, pass TEXT NOT NULL,
  prefs TEXT NOT NULL DEFAULT '{}', created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, name TEXT NOT NULL, original TEXT NOT NULL DEFAULT '', filename TEXT NOT NULL, thumb TEXT,
  mime TEXT NOT NULL, size INTEGER NOT NULL, width INTEGER, height INTEGER, duration REAL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS playlists (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL,
  duration REAL NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY, user_id INTEGER, name TEXT NOT NULL DEFAULT '', code TEXT, token TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'playlist', playlist_id INTEGER, schedule_id INTEGER,
  tags TEXT NOT NULL DEFAULT '[]', orientation TEXT NOT NULL DEFAULT 'default',
  brightness_mode TEXT NOT NULL DEFAULT 'auto', brightness INTEGER NOT NULL DEFAULT 100,
  info TEXT NOT NULL DEFAULT '{}', now_playing TEXT NOT NULL DEFAULT '{}', commands TEXT NOT NULL DEFAULT '[]',
  last_seen INTEGER NOT NULL DEFAULT 0, screenshot_at INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS telemetry (
  device_id TEXT NOT NULL, ts INTEGER NOT NULL, mem REAL, storage REAL, wifi REAL);
CREATE INDEX IF NOT EXISTS telemetry_dev ON telemetry(device_id, ts);
`);

export const q = {
  get: (sql, ...a) => db.prepare(sql).get(...a),
  all: (sql, ...a) => db.prepare(sql).all(...a),
  run: (sql, ...a) => db.prepare(sql).run(...a),
};
export const json = (s, fallback) => { try { return JSON.parse(s); } catch { return fallback; } };
