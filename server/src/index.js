import express from 'express';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { WebSocketServer } from 'ws';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { db, q, json, ROOT, MEDIA_DIR, SHOTS_DIR, JWT_SECRET } from './db.js';

const PORT = Number(process.env.PORT) || 3000;
const ONLINE_MS = 35000;
const now = () => Date.now();
const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : process.env.TRUST_PROXY); // ters vekil arkasında gerçek IP

// Oynatıcı APK içinden (file://) ve başka kökenlerden çağırır; kimlik doğrulama çerezle değil başlıkla yapılır.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '12mb' }));

const wrap = (fn) => (req, res, next) => { try { const r = fn(req, res, next); if (r && r.catch) r.catch(next); } catch (e) { next(e); } };
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

/* ---------------- Kimlik ---------------- */
const sign = (u) => jwt.sign({ uid: u.id }, JWT_SECRET, { expiresIn: '30d' });
const pubUser = (u) => ({ id: u.id, name: u.name, email: u.email, prefs: json(u.prefs, {}) });
function auth(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  try {
    const p = jwt.verify(m ? m[1] : '', JWT_SECRET);
    req.user = q.get('SELECT * FROM users WHERE id=?', p.uid);
    if (!req.user) throw new Error();
    next();
  } catch { bad(res, 'Oturum geçersiz', 401); }
}

// Basit deneme sınırı: IP başına dakikada en fazla `max` istek (her uç için ayrı sayaç)
const attempts = new Map();
const limit = (name, max) => (req, res, next) => {
  const k = name + req.ip, t = now(), a = (attempts.get(k) || []).filter((x) => t - x < 60000);
  if (a.length >= max) return bad(res, 'Çok fazla deneme. Lütfen biraz bekleyin.', 429);
  a.push(t); attempts.set(k, a); next();
};
setInterval(() => attempts.clear(), 600000).unref();
const limiter = limit('auth', 20);

app.post('/api/auth/register', limiter, wrap((req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || String(password || '').length < 6) return bad(res, 'Ad, geçerli e-posta ve en az 6 karakterli şifre gerekli');
  if (process.env.ALLOW_SIGNUP === 'false' && q.get('SELECT COUNT(*) c FROM users').c > 0) return bad(res, 'Yeni kayıt kapalı', 403);
  if (q.get('SELECT id FROM users WHERE email=?', email.toLowerCase())) return bad(res, 'Bu e-posta zaten kayıtlı', 409);
  const r = q.run('INSERT INTO users (name,email,pass,created_at) VALUES (?,?,?,?)', name.trim(), email.toLowerCase(), bcrypt.hashSync(password, 10), now());
  const u = q.get('SELECT * FROM users WHERE id=?', r.lastInsertRowid);
  res.json({ token: sign(u), user: pubUser(u) });
}));
app.post('/api/auth/login', limiter, wrap((req, res) => {
  const { email, password } = req.body || {};
  const u = q.get('SELECT * FROM users WHERE email=?', String(email || '').toLowerCase());
  if (!u || !bcrypt.compareSync(String(password || ''), u.pass)) return bad(res, 'E-posta veya şifre hatalı', 401);
  res.json({ token: sign(u), user: pubUser(u) });
}));
app.get('/api/auth/me', auth, (req, res) => res.json({ user: pubUser(req.user) }));
app.patch('/api/auth/me', auth, wrap((req, res) => {
  const { name, prefs, password } = req.body || {};
  if (name) q.run('UPDATE users SET name=? WHERE id=?', String(name).trim(), req.user.id);
  if (prefs) q.run('UPDATE users SET prefs=? WHERE id=?', JSON.stringify(Object.assign(json(req.user.prefs, {}), prefs)), req.user.id);
  if (password) {
    if (String(password).length < 6) return bad(res, 'Şifre en az 6 karakter olmalı');
    q.run('UPDATE users SET pass=? WHERE id=?', bcrypt.hashSync(String(password), 10), req.user.id);
  }
  res.json({ user: pubUser(q.get('SELECT * FROM users WHERE id=?', req.user.id)) });
}));

/* ---------------- Medya ---------------- */
const MEDIA_EXT = /^\.(jpe?g|png|gif|webp|avif|bmp|mp4|m4v|mov|webm|mkv|ogv)$/i;
const upload = multer({
  storage: multer.diskStorage({
    destination: MEDIA_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + (path.extname(file.originalname || '').toLowerCase().replace(/[^.a-z0-9]/g, '') || '')),
  }),
  limits: { fileSize: 2 * 1024 * 1024 * 1024 },
  // Yalnızca bilinen görsel/video uzantıları: yüklenen dosya aynı kökenden sunulduğu için HTML/SVG kabul edilmez
  fileFilter: (req, file, cb) => cb(null, /^(image|video)\//.test(file.mimetype) && MEDIA_EXT.test(path.extname(file.originalname || ''))),
});
const pubMedia = (m) => ({ ...m, user_id: undefined, src: '/media/files/' + m.filename, thumbSrc: m.thumb ? '/media/files/' + m.thumb : m.mime.startsWith('image/') ? '/media/files/' + m.filename : null });
const rmFile = (f) => f && fs.rm(path.join(MEDIA_DIR, path.basename(f)), { force: true }, () => {});

app.get('/api/media', auth, (req, res) => res.json(q.all('SELECT * FROM media WHERE user_id=? ORDER BY created_at DESC', req.user.id).map(pubMedia)));
app.post('/api/media', auth, upload.fields([{ name: 'file', maxCount: 1 }, { name: 'thumb', maxCount: 1 }]), wrap((req, res) => {
  const f = req.files && req.files.file && req.files.file[0];
  if (!f) return bad(res, 'Yalnızca görsel ve video yüklenebilir');
  const t = req.files.thumb && req.files.thumb[0];
  const id = crypto.randomUUID();
  const name = Buffer.from(f.originalname, 'latin1').toString('utf8');
  q.run('INSERT INTO media (id,user_id,name,original,filename,thumb,mime,size,width,height,duration,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    id, req.user.id, req.body.name || name, name, f.filename, t ? t.filename : null, f.mimetype, f.size,
    Number(req.body.width) || null, Number(req.body.height) || null, Number(req.body.duration) || null, now());
  res.json(pubMedia(q.get('SELECT * FROM media WHERE id=?', id)));
}));
app.patch('/api/media/:id', auth, wrap((req, res) => {
  const name = String((req.body || {}).name || '').trim();
  if (!name) return bad(res, 'Ad gerekli');
  q.run('UPDATE media SET name=? WHERE id=? AND user_id=?', name, req.params.id, req.user.id);
  res.json({ ok: true });
}));
// Kullanımdaki medya yanlışlıkla silinmesin: hangi listelerde geçtiğini bildir
function mediaUsage(userId, m) {
  return q.all('SELECT id,name,data FROM playlists WHERE user_id=?', userId).filter((p) => p.data.includes(m.filename)).map((p) => p.name);
}
app.post('/api/media/delete', auth, wrap((req, res) => {
  const out = { deleted: [], blocked: [] };
  for (const id of (req.body || {}).ids || []) {
    const m = q.get('SELECT * FROM media WHERE id=? AND user_id=?', id, req.user.id);
    if (!m) continue;
    const used = mediaUsage(req.user.id, m);
    if (used.length && !(req.body || {}).force) { out.blocked.push({ id, name: m.name, used }); continue; }
    q.run('DELETE FROM media WHERE id=?', id);
    rmFile(m.filename); rmFile(m.thumb);
    out.deleted.push(id);
  }
  res.json(out);
}));
app.use('/media/files', (req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox"); next(); }, express.static(MEDIA_DIR, { maxAge: '365d', immutable: true, index: false }));

/* ---------------- Oynatma listeleri ---------------- */
const emptyData = (portrait) => ({
  width: portrait ? 1080 : 1920, height: portrait ? 1920 : 1080, background: '#000000', advanced: true,
  layers: [{ id: 'l1', name: 'Katman 1', visible: true, locked: false, clips: [] }],
});
const duration = (data) => { let d = 0; for (const l of data.layers || []) for (const c of l.clips || []) d = Math.max(d, c.start + c.duration); return d; };
const pubList = (p, full) => ({ id: p.id, name: p.name, duration: p.duration, created_at: p.created_at, updated_at: p.updated_at, ...(full ? { data: json(p.data, emptyData()) } : { width: json(p.data, {}).width, height: json(p.data, {}).height }) });
const ownList = (req) => q.get('SELECT * FROM playlists WHERE id=? AND user_id=?', req.params.id, req.user.id);

app.get('/api/playlists', auth, (req, res) => res.json(q.all('SELECT * FROM playlists WHERE user_id=? ORDER BY updated_at DESC', req.user.id).map((p) => pubList(p, req.query.full === '1'))));
app.post('/api/playlists', auth, wrap((req, res) => {
  const b = req.body || {};
  const data = b.data || emptyData(b.orientation === 'portrait');
  const r = q.run('INSERT INTO playlists (user_id,name,data,duration,created_at,updated_at) VALUES (?,?,?,?,?,?)', req.user.id, String(b.name || 'Yeni Oynatma Listesi').trim(), JSON.stringify(data), duration(data), now(), now());
  res.json(pubList(q.get('SELECT * FROM playlists WHERE id=?', r.lastInsertRowid), true));
}));
app.get('/api/playlists/:id', auth, wrap((req, res) => { const p = ownList(req); p ? res.json(pubList(p, true)) : bad(res, 'Bulunamadı', 404); }));
app.put('/api/playlists/:id', auth, wrap((req, res) => {
  const p = ownList(req);
  if (!p) return bad(res, 'Bulunamadı', 404);
  const b = req.body || {};
  const data = b.data || json(p.data, emptyData());
  q.run('UPDATE playlists SET name=?, data=?, duration=?, updated_at=? WHERE id=?', String(b.name || p.name).trim(), JSON.stringify(data), duration(data), now(), p.id);
  pokeUser(req.user.id);
  res.json(pubList(q.get('SELECT * FROM playlists WHERE id=?', p.id), true));
}));
app.post('/api/playlists/:id/duplicate', auth, wrap((req, res) => {
  const p = ownList(req);
  if (!p) return bad(res, 'Bulunamadı', 404);
  const r = q.run('INSERT INTO playlists (user_id,name,data,duration,created_at,updated_at) VALUES (?,?,?,?,?,?)', req.user.id, p.name + ' (Kopya)', p.data, p.duration, now(), now());
  res.json(pubList(q.get('SELECT * FROM playlists WHERE id=?', r.lastInsertRowid)));
}));
function listUsage(userId, id) {
  const used = [];
  for (const d of q.all("SELECT name,id FROM devices WHERE user_id=? AND content_type='playlist' AND playlist_id=?", userId, id)) used.push('Ekran: ' + (d.name || d.id.slice(0, 8)));
  for (const s of q.all('SELECT name,data FROM schedules WHERE user_id=?', userId)) {
    const sd = json(s.data, {});
    if (sd.defaultPlaylistId == id || (sd.rules || []).some((r) => r.playlistId == id)) used.push('Zamanlama: ' + s.name);
  }
  for (const p of q.all('SELECT name,data FROM playlists WHERE user_id=? AND id<>?', userId, id))
    if ((json(p.data, {}).layers || []).some((l) => l.clips.some((c) => c.type === 'playlist' && c.props && c.props.playlistId == id))) used.push('Liste: ' + p.name);
  return used;
}
app.delete('/api/playlists/:id', auth, wrap((req, res) => {
  const p = ownList(req);
  if (!p) return bad(res, 'Bulunamadı', 404);
  const used = listUsage(req.user.id, p.id);
  if (used.length) return res.status(409).json({ error: 'Bu oynatma listesi kullanımda: ' + used.join(', '), used });
  q.run('DELETE FROM playlists WHERE id=?', p.id);
  res.json({ ok: true });
}));

/* ---------------- Zamanlamalar ---------------- */
const pubSched = (s) => ({ id: s.id, name: s.name, created_at: s.created_at, updated_at: s.updated_at, data: json(s.data, { rules: [], defaultPlaylistId: null }) });
const ownSched = (req) => q.get('SELECT * FROM schedules WHERE id=? AND user_id=?', req.params.id, req.user.id);
app.get('/api/schedules', auth, (req, res) => res.json(q.all('SELECT * FROM schedules WHERE user_id=? ORDER BY updated_at DESC', req.user.id).map(pubSched)));
app.post('/api/schedules', auth, wrap((req, res) => {
  const b = req.body || {};
  const r = q.run('INSERT INTO schedules (user_id,name,data,created_at,updated_at) VALUES (?,?,?,?,?)', req.user.id, String(b.name || 'Yeni Profil').trim(), JSON.stringify(b.data || { rules: [], defaultPlaylistId: null }), now(), now());
  res.json(pubSched(q.get('SELECT * FROM schedules WHERE id=?', r.lastInsertRowid)));
}));
app.get('/api/schedules/:id', auth, wrap((req, res) => { const s = ownSched(req); s ? res.json(pubSched(s)) : bad(res, 'Bulunamadı', 404); }));
app.put('/api/schedules/:id', auth, wrap((req, res) => {
  const s = ownSched(req);
  if (!s) return bad(res, 'Bulunamadı', 404);
  const b = req.body || {};
  q.run('UPDATE schedules SET name=?, data=?, updated_at=? WHERE id=?', String(b.name || s.name).trim(), JSON.stringify(b.data || json(s.data, {})), now(), s.id);
  pokeUser(req.user.id);
  res.json(pubSched(q.get('SELECT * FROM schedules WHERE id=?', s.id)));
}));
app.post('/api/schedules/:id/duplicate', auth, wrap((req, res) => {
  const s = ownSched(req);
  if (!s) return bad(res, 'Bulunamadı', 404);
  const r = q.run('INSERT INTO schedules (user_id,name,data,created_at,updated_at) VALUES (?,?,?,?,?)', req.user.id, s.name + ' (Kopya)', s.data, now(), now());
  res.json(pubSched(q.get('SELECT * FROM schedules WHERE id=?', r.lastInsertRowid)));
}));
app.delete('/api/schedules/:id', auth, wrap((req, res) => {
  const s = ownSched(req);
  if (!s) return bad(res, 'Bulunamadı', 404);
  const used = q.all("SELECT name,id FROM devices WHERE user_id=? AND content_type='schedule' AND schedule_id=?", req.user.id, s.id);
  if (used.length) return res.status(409).json({ error: 'Bu zamanlama şu ekranlarda kullanılıyor: ' + used.map((d) => d.name || d.id.slice(0, 8)).join(', ') });
  q.run('DELETE FROM schedules WHERE id=?', s.id);
  res.json({ ok: true });
}));

/* ---------------- Cihazlar ---------------- */
const pubDevice = (d) => ({
  id: d.id, name: d.name, content_type: d.content_type, playlist_id: d.playlist_id, schedule_id: d.schedule_id,
  tags: json(d.tags, []), orientation: d.orientation, brightness_mode: d.brightness_mode, brightness: d.brightness,
  info: json(d.info, {}), now_playing: json(d.now_playing, {}), last_seen: d.last_seen, online: now() - d.last_seen < ONLINE_MS,
  screenshot_at: d.screenshot_at, created_at: d.created_at,
});
const ownDevice = (req) => q.get('SELECT * FROM devices WHERE id=? AND user_id=?', req.params.id, req.user.id);
const pushCmd = (d, type) => { const c = json(d.commands, []); c.push({ type, at: now() }); q.run('UPDATE devices SET commands=? WHERE id=?', JSON.stringify(c.slice(-10)), d.id); poke(d.id); };

app.get('/api/devices', auth, (req, res) => res.json(q.all('SELECT * FROM devices WHERE user_id=? ORDER BY created_at', req.user.id).map(pubDevice)));
app.post('/api/devices/pair', auth, wrap((req, res) => {
  const code = String((req.body || {}).code || '').replace(/\s/g, '').toUpperCase();
  const d = code && q.get('SELECT * FROM devices WHERE code=? AND user_id IS NULL', code);
  if (!d) return bad(res, 'Kod bulunamadı. Ekrandaki 6 haneli kodu kontrol edin.', 404);
  q.run('UPDATE devices SET user_id=?, code=NULL, name=? WHERE id=?', req.user.id, String((req.body || {}).name || '').trim(), d.id);
  poke(d.id);
  res.json(pubDevice(q.get('SELECT * FROM devices WHERE id=?', d.id)));
}));
app.get('/api/devices/:id', auth, wrap((req, res) => {
  const d = ownDevice(req);
  if (!d) return bad(res, 'Bulunamadı', 404);
  res.json({ ...pubDevice(d), telemetry: q.all('SELECT ts,mem,storage,wifi FROM telemetry WHERE device_id=? ORDER BY ts DESC LIMIT 120', d.id).reverse() });
}));
function applyDevicePatch(userId, d, b) {
  const set = [], val = [];
  const put = (k, v) => { set.push(k + '=?'); val.push(v); };
  if (b.name != null) put('name', String(b.name).trim());
  if (b.content_type && ['playlist', 'schedule'].includes(b.content_type)) put('content_type', b.content_type);
  if ('playlist_id' in b) put('playlist_id', b.playlist_id && q.get('SELECT id FROM playlists WHERE id=? AND user_id=?', b.playlist_id, userId) ? Number(b.playlist_id) : null);
  if ('schedule_id' in b) put('schedule_id', b.schedule_id && q.get('SELECT id FROM schedules WHERE id=? AND user_id=?', b.schedule_id, userId) ? Number(b.schedule_id) : null);
  if (Array.isArray(b.tags)) put('tags', JSON.stringify([...new Set(b.tags.map((t) => String(t).trim()).filter(Boolean))]));
  if (b.orientation && ['default', '0', '90', '180', '270'].includes(String(b.orientation))) put('orientation', String(b.orientation));
  if (b.brightness_mode && ['auto', 'manual'].includes(b.brightness_mode)) put('brightness_mode', b.brightness_mode);
  if (b.brightness != null) put('brightness', Math.max(0, Math.min(100, Math.round(Number(b.brightness) || 0))));
  if (set.length) q.run(`UPDATE devices SET ${set.join(',')} WHERE id=?`, ...val, d.id);
  poke(d.id);
}
app.patch('/api/devices/:id', auth, wrap((req, res) => {
  const d = ownDevice(req);
  if (!d) return bad(res, 'Bulunamadı', 404);
  applyDevicePatch(req.user.id, d, req.body || {});
  res.json(pubDevice(q.get('SELECT * FROM devices WHERE id=?', d.id)));
}));
// "Ekrana Gönder": bir liste/zamanlamayı seçilen ekranlara ve/veya etiketlere tek adımda ata
app.post('/api/devices/assign', auth, wrap((req, res) => {
  const b = req.body || {};
  const all = q.all('SELECT * FROM devices WHERE user_id=?', req.user.id);
  const ids = new Set(b.deviceIds || []);
  const tags = new Set(b.tags || []);
  let n = 0;
  for (const d of all) {
    if (!ids.has(d.id) && !json(d.tags, []).some((t) => tags.has(t))) continue;
    applyDevicePatch(req.user.id, d, b.playlist_id ? { content_type: 'playlist', playlist_id: b.playlist_id } : { content_type: 'schedule', schedule_id: b.schedule_id });
    n++;
  }
  res.json({ count: n });
}));
app.post('/api/devices/:id/command', auth, wrap((req, res) => {
  const d = ownDevice(req);
  if (!d) return bad(res, 'Bulunamadı', 404);
  const type = (req.body || {}).type;
  if (!['reload', 'identify', 'screenshot', 'wifi'].includes(type)) return bad(res, 'Bilinmeyen komut');
  pushCmd(d, type);
  res.json({ ok: true });
}));
app.get('/api/devices/:id/screenshot', auth, wrap((req, res) => {
  const d = ownDevice(req);
  const f = d && path.join(SHOTS_DIR, d.id + '.jpg');
  if (!d || !fs.existsSync(f)) return bad(res, 'Görüntü yok', 404);
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(f);
}));
app.delete('/api/devices/:id', auth, wrap((req, res) => {
  const d = ownDevice(req);
  if (!d) return bad(res, 'Bulunamadı', 404);
  q.run('DELETE FROM telemetry WHERE device_id=?', d.id);
  q.run('DELETE FROM devices WHERE id=?', d.id);
  poke(d.id);
  res.json({ ok: true });
}));

/* ---------------- Oynatıcı API ---------------- */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() {
  for (;;) {
    let c = '';
    for (const b of crypto.randomBytes(6)) c += CODE_CHARS[b % CODE_CHARS.length];
    if (!q.get('SELECT id FROM devices WHERE code=?', c)) return c;
  }
}
// Cihaza gidecek içerik paketi: atanmış liste/zamanlama + iç içe listeler + ayarlar
function contentFor(d) {
  const out = { mode: 'none', playlistId: null, schedule: null, playlists: {}, settings: { name: d.name, orientation: d.orientation, brightnessMode: d.brightness_mode, brightness: d.brightness } };
  const add = (id, depth = 0) => {
    if (!id || out.playlists[id] || depth > 3) return;
    const p = q.get('SELECT * FROM playlists WHERE id=? AND user_id=?', id, d.user_id);
    if (!p) return;
    const data = json(p.data, null);
    if (!data) return;
    out.playlists[id] = { name: p.name, data };
    for (const l of data.layers || []) for (const c of l.clips || []) if (c.type === 'playlist' && c.props) add(c.props.playlistId, depth + 1);
  };
  if (d.content_type === 'schedule' && d.schedule_id) {
    const s = q.get('SELECT * FROM schedules WHERE id=? AND user_id=?', d.schedule_id, d.user_id);
    if (s) {
      out.mode = 'schedule';
      out.schedule = json(s.data, { rules: [] });
      add(out.schedule.defaultPlaylistId);
      for (const r of out.schedule.rules || []) add(r.playlistId);
    }
  } else if (d.playlist_id) {
    out.mode = 'playlist';
    out.playlistId = d.playlist_id;
    add(d.playlist_id);
  }
  return out;
}
const deviceByToken = (t) => (t ? q.get('SELECT * FROM devices WHERE token=?', String(t)) : null);

app.post('/api/player/hello', limit('hello', 120), wrap((req, res) => {
  const b = req.body || {};
  let d = deviceByToken(b.token);
  if (!d) {
    const id = crypto.randomUUID();
    q.run('INSERT INTO devices (id,code,token,info,created_at,last_seen) VALUES (?,?,?,?,?,?)', id, newCode(), crypto.randomBytes(24).toString('hex'), JSON.stringify(b.info || {}), now(), now());
    d = q.get('SELECT * FROM devices WHERE id=?', id);
  }
  res.json({ deviceId: d.id, token: d.token, paired: !!d.user_id, code: d.code });
}));
app.post('/api/player/heartbeat', wrap((req, res) => {
  const b = req.body || {};
  const d = deviceByToken(b.token);
  if (!d) return res.status(404).json({ error: 'unknown' }); // cihaz silinmiş: oynatıcı yeniden kayıt olur
  const info = b.info || {};
  q.run('UPDATE devices SET last_seen=?, info=?, now_playing=?, commands=? WHERE id=?', now(), JSON.stringify(info), JSON.stringify(b.playing || {}), '[]', d.id);
  const last = q.get('SELECT MAX(ts) t FROM telemetry WHERE device_id=?', d.id).t || 0;
  if (now() - last > 55000) {
    q.run('INSERT INTO telemetry (device_id,ts,mem,storage,wifi) VALUES (?,?,?,?,?)', d.id, now(), info.freeMem ?? null, info.freeStorage ?? null, info.wifiSignal ?? null);
    q.run('DELETE FROM telemetry WHERE device_id=? AND ts<?', d.id, now() - 7 * 864e5);
  }
  if (!d.user_id) return res.json({ paired: false, code: d.code });
  const content = contentFor(d);
  const version = crypto.createHash('sha1').update(JSON.stringify(content)).digest('hex');
  res.json({ paired: true, version, commands: json(d.commands, []), content: b.version === version ? undefined : content });
}));
app.post('/api/player/screenshot', wrap((req, res) => {
  const b = req.body || {};
  const d = deviceByToken(b.token);
  const m = /^data:image\/jpeg;base64,(.+)$/.exec(b.image || '');
  if (!d || !m) return bad(res, 'Geçersiz');
  fs.writeFileSync(path.join(SHOTS_DIR, d.id + '.jpg'), Buffer.from(m[1], 'base64'));
  q.run('UPDATE devices SET screenshot_at=? WHERE id=?', now(), d.id);
  res.json({ ok: true });
}));

/* ---------------- Widget verileri (hava durumu, haber) ---------------- */
// Hem panel (JWT) hem oynatıcı (cihaz token'ı) çağırabilir
function anyAuth(req, res, next) {
  if (deviceByToken(req.query.token)) return next();
  auth(req, res, next);
}
const cache = new Map();
async function cached(key, ttl, fn) {
  const c = cache.get(key);
  if (c && now() - c.at < ttl) return c.v;
  try { const v = await fn(); cache.set(key, { at: now(), v }); return v; }
  catch (e) { if (c) return c.v; throw e; }
}
const getJson = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
app.get('/api/widgets/weather', anyAuth, wrap(async (req, res) => {
  const city = String(req.query.city || 'İstanbul').slice(0, 80);
  try {
    res.json(await cached('w:' + city.toLowerCase(), 15 * 60000, async () => {
      const g = await getJson('https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=' + encodeURIComponent(city));
      const loc = g.results && g.results[0];
      if (!loc) throw new Error('Şehir bulunamadı');
      const f = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`);
      return { city: loc.name, temp: f.current.temperature_2m, code: f.current.weather_code, days: f.daily.time.map((t, i) => ({ date: t, code: f.daily.weather_code[i], max: f.daily.temperature_2m_max[i], min: f.daily.temperature_2m_min[i] })) };
    }));
  } catch (e) { res.status(502).json({ error: String(e.message || e) }); }
}));
const isPrivateHost = (hn) => /^(localhost|.*\.local|.*\.internal)$/i.test(hn) || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hn) || hn.includes(':');
const unx = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
app.get('/api/widgets/rss', anyAuth, wrap(async (req, res) => {
  let u;
  try { u = new URL(String(req.query.url)); } catch { return bad(res, 'Geçersiz adres'); }
  if (!/^https?:$/.test(u.protocol) || isPrivateHost(u.hostname)) return bad(res, 'Bu adrese izin verilmiyor');
  try {
    res.json(await cached('r:' + u.href, 10 * 60000, async () => {
      const r = await fetch(u, { signal: AbortSignal.timeout(10000), redirect: 'error' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const xml = (await r.text()).slice(0, 2e6);
      const items = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<title[^>]*>([\s\S]*?)<\/title>/g)].slice(0, 30).map((m) => ({ title: unx(m[2]) })).filter((i) => i.title);
      return { items };
    }));
  } catch (e) { res.status(502).json({ error: String(e.message || e) }); }
}));

app.get('/api/server-info', (req, res) => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  res.json({ name: 'XPrince Signage', version: '1.0.0', ips, port: PORT });
});

/* ---------------- Statik dosyalar ---------------- */
const playerDist = path.join(ROOT, 'player/dist');
const webDist = path.join(ROOT, 'web/dist');
// Önce yeni derlenen APK, yoksa depoyla gelen hazır APK
const apks = [path.join(ROOT, 'android/app/build/outputs/apk/release/xprince-player.apk'), path.join(ROOT, 'release/xprince-player.apk')];
app.get('/download/player.apk', (req, res) => { const f = apks.find((p) => fs.existsSync(p)); f ? res.download(f, 'xprince-player.apk') : bad(res, 'APK bulunamadı (npm run apk ile derleyin)', 404); });
app.use('/player', express.static(playerDist));
app.use(express.static(webDist));
app.get(/^\/(?!api\/|media\/|player\/).*/, (req, res) => {
  const f = path.join(webDist, 'index.html');
  fs.existsSync(f) ? res.sendFile(f) : res.status(503).send('Panel derlenmemiş. "npm start" ile çalıştırın.');
});
app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return bad(res, 'Dosya çok büyük', 413);
  console.error(err);
  bad(res, 'Sunucu hatası', 500);
});

/* ---------------- WebSocket: cihazı anında dürt ---------------- */
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const sockets = new Map(); // deviceId -> Set<ws>
wss.on('connection', (ws, req) => {
  const d = deviceByToken(new URL(req.url, 'http://x').searchParams.get('token'));
  if (!d) return ws.close();
  if (!sockets.has(d.id)) sockets.set(d.id, new Set());
  sockets.get(d.id).add(ws);
  ws.on('close', () => sockets.get(d.id) && sockets.get(d.id).delete(ws));
  ws.on('error', () => {});
});
function poke(deviceId) { for (const ws of sockets.get(deviceId) || []) { try { ws.send('poke'); } catch {} } }
function pokeUser(userId) { for (const d of q.all('SELECT id FROM devices WHERE user_id=?', userId)) poke(d.id); }
// Hiç eşlenmemiş ve bir gündür görülmeyen kayıtları temizle
setInterval(() => q.run('DELETE FROM devices WHERE user_id IS NULL AND last_seen<?', now() - 864e5), 3600000).unref();
setInterval(() => { for (const set of sockets.values()) for (const ws of set) { try { ws.ping(); } catch {} } }, 25000);

server.listen(PORT, () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log('\n  XPrince Signage çalışıyor');
  console.log(`  Panel     : http://localhost:${PORT}`);
  for (const ip of ips) console.log(`  Ağ adresi : http://${ip}:${PORT}   (ekranlar bu adresi kullanır)`);
  console.log(`  Oynatıcı  : http://localhost:${PORT}/player\n`);
});
process.on('SIGTERM', () => { db.close(); process.exit(0); });
process.on('SIGINT', () => { db.close(); process.exit(0); });
