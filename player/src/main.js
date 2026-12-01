// Ekran oynatıcısı. Tarayıcıda /player adresinden, Android'de APK içine gömülü olarak çalışır.
// İçerik ve haftalık plan cihazda saklanır; bağlantı kopsa da kendi saatine göre oynamaya devam eder.
import { Stage, playlistDuration, resolveSchedule, mediaUrls } from '../../shared/render.js';
import qrcode from 'qrcode-generator';

const N = window.XPNative || null; // Android köprüsü (yoksa tarayıcıdayız)
const APP_VERSION = '1.0.3';
const $ = (id) => document.getElementById(id);
const rot = $('rot'), stageEl = $('stage'), ui = $('ui'), ident = $('ident'), dim = $('dim');

const store = {
  get(k) { try { return (N ? N.getStore(k) : localStorage.getItem('xp.' + k)) || ''; } catch (e) { return ''; } },
  set(k, v) { try { N ? N.setStore(k, v) : localStorage.setItem('xp.' + k, v); } catch (e) {} },
};
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

let base = N ? store.get('server') : location.origin;
let token = store.get('token');
let content = lsGet('xp.content');
let version = store.get('version');
let stage = null, current = null; // current: { id, data, dur, name }
let paired = !!content;
const cached = {}; // src -> yerel dosya adresi (yalnızca APK)

/* ---------------- Yerleşim: döndürme + sığdırma ---------------- */
function layout() {
  const r = Number((content && content.settings && content.settings.orientation) || 0) || 0;
  const vw = window.innerWidth, vh = window.innerHeight, sw = r % 180 ? vh : vw, sh = r % 180 ? vw : vh;
  rot.style.width = sw + 'px';
  rot.style.height = sh + 'px';
  rot.style.transform = `translate(-50%,-50%) rotate(${r}deg)`;
  if (current) {
    const d = current.data, s = Math.min(sw / d.width, sh / d.height);
    stageEl.style.transform = `scale(${s})`;
    stageEl.style.left = (sw - d.width * s) / 2 + 'px';
    stageEl.style.top = (sh - d.height * s) / 2 + 'px';
    rot.style.background = d.background || '#000';
  } else rot.style.background = '#000';
}
window.addEventListener('resize', layout);

function applySettings() {
  const s = (content && content.settings) || {};
  const manual = s.brightnessMode === 'manual';
  if (N) { try { N.setBrightness(manual ? Math.max(0.01, (s.brightness || 0) / 100) : -1); } catch (e) {} }
  else dim.style.opacity = manual ? Math.min(0.9, 1 - (s.brightness || 0) / 100) : 0;
  layout();
}

/* ---------------- Ekranlar ---------------- */
function screen(html) { ui.innerHTML = html ? `<div class="scr">${html}</div>` : ''; }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const brand = '<h1>XPrince<i>.</i></h1>';

function showSetup(msg) {
  screen(`${brand}<p>Sunucu adresini girin (panelin açıldığı adres).</p>
    <input id="srv" type="url" inputmode="url" placeholder="http://192.168.1.10:3000" value="${esc(base || '')}">
    <p class="small">${esc(msg || 'Örnek: http://192.168.1.10:3000 veya https://ekran.sirketiniz.com')}</p>
    <div><button id="ok">Bağlan</button>${N ? '<button class="g" id="wifi">WiFi Ayarları</button>' : ''}</div>`);
  const inp = $('srv');
  inp.focus();
  const go = () => {
    let v = inp.value.trim().replace(/\/+$/, '');
    if (!v) return;
    if (!/^https?:\/\//.test(v)) v = 'http://' + v;
    fetch(v + '/api/server-info').then((r) => r.json()).then(() => {
      base = v; store.set('server', v); token = ''; store.set('token', ''); screen(''); hello();
    }).catch(() => showSetup('Sunucuya ulaşılamadı: ' + v));
  };
  $('ok').onclick = go;
  inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  if ($('wifi')) $('wifi').onclick = () => N.openWifi();
}

function showPair(code) {
  const url = base + '/dashboard/devices?pair=' + code;
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  screen(`<div class="pair"><div class="qr">${qr.createSvgTag({ scalable: true, margin: 0 })}</div><div>${brand}
    <p>Bu ekranı eşlemek için panelde <b>Cihazlar → Cihaz Eşle</b> bölümüne kodu girin<br>ya da QR kodu telefonunuzla okutun.</p>
    <div class="code">${esc(code)}</div><p class="small">${esc(base)}</p></div></div>`);
}

function showIdle() {
  const n = (content && content.settings && content.settings.name) || '';
  screen(`${brand}<p>${n ? esc(n) + ' • ' : ''}Bu ekrana henüz içerik atanmadı.</p><p class="small">Panelden bir oynatma listesi veya zamanlama gönderin.</p>`);
}

// Gizli ayar menüsü: 3 sn içinde 5 dokunuş ya da kumandada MENU tuşu
let taps = [];
function settingsMenu() {
  screen(`${brand}<p>Sunucu: ${esc(base || '-')}</p><p class="small">Sürüm ${APP_VERSION}</p>
    <div><button id="s1">Devam</button><button class="g" id="s2">Sunucuyu Değiştir</button>${N ? '<button class="g" id="s3">WiFi</button><button class="g" id="s4">Çıkış</button>' : ''}</div>`);
  $('s1').onclick = () => { screen(''); pick(true); };
  $('s1').focus();
  $('s2').onclick = () => showSetup();
  if (N) { $('s3').onclick = () => N.openWifi(); $('s4').onclick = () => N.exit(); }
}
document.addEventListener('pointerdown', () => {
  const t = Date.now();
  taps = taps.filter((x) => t - x < 3000); taps.push(t);
  if (taps.length >= 5 && !ui.firstChild) { taps = []; settingsMenu(); }
});
document.addEventListener('keydown', (e) => { if ((e.key === 'ContextMenu' || e.key === 'F1') && !ui.firstChild) settingsMenu(); });
window.__xpMenu = () => { if (!ui.firstChild) settingsMenu(); };

/* ---------------- Oynatma ---------------- */
const noCache = {}; // yerel kopyası oynatılamayan dosyalar: sunucudan akıtılır
const resolveUrl = (src) => (!noCache[src] && cached[src]) || (/^https?:/.test(src) ? src : base + src);
let issue = null;
function onMediaIssue(i) {
  issue = { clip: i.clip, code: i.code, msg: String(i.msg || '').slice(0, 120), state: i.state, net: i.net, local: !!(cached[i.src] && !noCache[i.src]), at: Date.now() };
  // Yerel kopya oynamıyorsa bir kez de doğrudan sunucudan dene
  if (i.code !== 'stall' && cached[i.src] && !noCache[i.src]) { noCache[i.src] = 1; setTimeout(() => pick(true), 500); }
}
function fetchJson(path) {
  const key = 'xp.w.' + path;
  return fetch(base + path + (path.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(token))
    .then((r) => r.json()).then((d) => { if (d && !d.error) lsSet(key, d); return d && !d.error ? d : lsGet(key); })
    .catch(() => lsGet(key)); // çevrimdışıyken son güncelleme gösterilir
}

function wantedId() {
  if (!content) return null;
  if (content.mode === 'schedule') return resolveSchedule(content.schedule, new Date());
  return content.mode === 'playlist' ? content.playlistId : null;
}

function pick(force) {
  if (!paired) return;
  const id = wantedId();
  const p = id && content.playlists[id];
  const dur = p ? playlistDuration(p.data) : 0;
  if (!p || dur <= 0) {
    if (stage) { stage.destroy(); stage = null; }
    current = null;
    if (!ui.firstChild || force) showIdle();
    layout();
    return;
  }
  if (!force && current && current.id == id && current.raw === p) return;
  if (stage) stage.destroy();
  stageEl.innerHTML = '';
  current = { id, raw: p, data: p.data, dur, name: p.name };
  stage = new Stage(stageEl, { resolveUrl, fetchJson, onMediaIssue, getPlaylist: (pid) => content.playlists[pid] });
  stage.setData(p.data);
  screen('');
  layout();
}

// Duvar saatine göre döngü: aynı listeyi oynatan ekranlar kendiliğinden eş zamanlı kalır
function frame() {
  if (stage && current && !ui.firstChild) stage.update((Date.now() / 1000) % current.dur, true);
  requestAnimationFrame(frame);
}
setInterval(() => { if (!ui.firstChild || !current) pick(false); }, 1000);

function nowPlaying() {
  if (!current || !stage) return {};
  const t = (Date.now() / 1000) % current.dur;
  const a = stage.activeClips(t);
  return { playlistId: current.id, playlist: current.name, clip: a.length ? a[0].c.name : '', t: Math.round(t * 10) / 10, duration: current.dur, issue: issue && Date.now() - issue.at < 120000 ? issue : undefined };
}

/* ---------------- Medya önbelleği (APK) ---------------- */
window.__xpCached = (src, url) => { cached[src] = url; };
function syncCache() {
  if (!N || !content) return;
  const set = new Set();
  for (const id in content.playlists) mediaUrls(content.playlists[id].data, set);
  const list = [...set].filter((s) => !/^https?:/.test(s));
  try {
    for (const s of list) { const u = N.getCached(s); if (u) cached[s] = u; }
    N.cacheMedia(JSON.stringify(list), base);
  } catch (e) {}
}

/* ---------------- Sunucu ile konuşma ---------------- */
function info() {
  let n = {};
  if (N) { try { n = JSON.parse(N.getInfo()); } catch (e) {} }
  return Object.assign({ platform: N ? 'Android' : 'Web', appVersion: APP_VERSION, resolution: screenSize(), userAgent: N ? undefined : navigator.userAgent.slice(0, 120) }, n);
}
const screenSize = () => Math.round(window.innerWidth * devicePixelRatio) + '×' + Math.round(window.innerHeight * devicePixelRatio);
const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  .then((r) => r.json().then((j) => ({ status: r.status, j })));

function hello() {
  if (!base) return showSetup();
  post('/api/player/hello', { token, info: info() }).then(({ j }) => {
    token = j.token; store.set('token', token);
    if (!j.paired) { paired = false; showPair(j.code); }
    connectWs();
    beat();
  }).catch(() => {
    if (content) { paired = true; pick(false); } // çevrimdışı açılış: saklanan içerikle devam
    else screen(`${brand}<p>Sunucuya bağlanılamıyor…</p><p class="small">${esc(base)}</p>`);
    setTimeout(hello, 8000);
  });
}

let beating = false, helloOk = false;
function beat() {
  if (!token || !base || beating) return;
  beating = true;
  post('/api/player/heartbeat', { token, version, info: info(), playing: nowPlaying() }).then(({ status, j }) => {
    helloOk = true;
    if (status === 404) { // cihaz panelden kaldırılmış
      token = ''; store.set('token', ''); content = null; lsSet('xp.content', null); version = ''; store.set('version', '');
      paired = false; if (stage) { stage.destroy(); stage = null; } current = null; hello();
      return;
    }
    if (!j.paired) { paired = false; if (!ui.querySelector('.code')) showPair(j.code); return; }
    const was = paired;
    paired = true;
    if (j.content) {
      content = j.content; version = j.version;
      lsSet('xp.content', content); store.set('version', version);
      syncCache(); applySettings(); pick(false);
    } else if (!was) { screen(''); pick(true); }
    for (const c of j.commands || []) command(c.type);
  }).catch(() => {}).then(() => { beating = false; });
}
setInterval(beat, 10000);

function command(type) {
  if (type === 'reload') { N ? N.reload() : location.reload(); }
  else if (type === 'identify') {
    ident.firstChild.textContent = (content && content.settings && content.settings.name) || 'Ekran';
    ident.lastChild.textContent = token ? 'Bu ekran panelden çağrıldı' : '';
    ident.style.display = 'flex';
    setTimeout(() => (ident.style.display = 'none'), 10000);
  } else if (type === 'wifi' && N) N.openWifi();
  else if (type === 'screenshot' && N) N.screenshot();
}
window.__xpShot = (dataUrl) => { post('/api/player/screenshot', { token, image: dataUrl }).catch(() => {}); };

let ws = null;
function connectWs() {
  if (ws || !token) return;
  try {
    ws = new WebSocket(base.replace(/^http/, 'ws') + '/ws?token=' + encodeURIComponent(token));
    ws.onmessage = () => beat();
    ws.onclose = ws.onerror = () => { if (ws) { ws = null; setTimeout(connectWs, 5000); } };
  } catch (e) { ws = null; }
}

/* ---------------- Başlangıç ---------------- */
applySettings();
if (content) { if (N) syncCache(); pick(false); }
requestAnimationFrame(frame);
hello();
