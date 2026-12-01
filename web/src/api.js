const KEY = 'xp.jwt';
export const getToken = () => localStorage.getItem(KEY) || '';
export const setToken = (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));

export async function api(path, opts = {}) {
  const headers = { Authorization: 'Bearer ' + getToken() };
  let body = opts.body;
  if (body && !(body instanceof FormData)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
  const r = await fetch('/api' + path, { method: opts.method || (body ? 'POST' : 'GET'), headers, body });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && !path.startsWith('/auth/log')) { setToken(''); if (!location.pathname.startsWith('/login')) location.href = '/login'; }
  if (!r.ok) { const e = new Error(j.error || 'İstek başarısız'); e.status = r.status; e.data = j; throw e; }
  return j;
}

// Yükleme: görsel/video boyutunu ve süresini tarayıcıda okur, videodan kapak karesi çıkarır
function probe(file) {
  return new Promise((res) => {
    const url = URL.createObjectURL(file);
    const done = (v) => { URL.revokeObjectURL(url); res(v); };
    if (file.type.startsWith('image/')) {
      const i = new Image();
      i.onload = () => done({ width: i.naturalWidth, height: i.naturalHeight });
      i.onerror = () => done({});
      i.src = url;
    } else {
      const v = document.createElement('video');
      v.muted = true; v.preload = 'auto'; v.playsInline = true;
      const t = setTimeout(() => done({}), 15000);
      v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); };
      v.onseeked = () => {
        clearTimeout(t);
        const meta = { width: v.videoWidth, height: v.videoHeight, duration: v.duration };
        try {
          const c = document.createElement('canvas'), k = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight));
          c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          c.toBlob((b) => done({ ...meta, thumb: b }), 'image/jpeg', 0.8);
        } catch { done(meta); }
      };
      v.onerror = () => { clearTimeout(t); done({}); };
      v.src = url;
    }
  });
}

export async function uploadMedia(file, onProgress) {
  const meta = await probe(file);
  const fd = new FormData();
  for (const k of ['width', 'height', 'duration']) if (meta[k]) fd.append(k, meta[k]);
  fd.append('file', file);
  if (meta.thumb) fd.append('thumb', meta.thumb, 'thumb.jpg');
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/media');
    x.setRequestHeader('Authorization', 'Bearer ' + getToken());
    x.upload.onprogress = (e) => onProgress && e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} x.status < 300 ? res(j) : rej(new Error(j.error || 'Yükleme başarısız')); };
    x.onerror = () => rej(new Error('Yükleme başarısız'));
    x.send(fd);
  });
}

export const fmtDur = (s) => { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const fmtBytes = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1024).toFixed(1) + ' KB');
export const fmtDate = (t) => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
export const fmtAgo = (t) => {
  if (!t) return 'hiç';
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 5) return 'şimdi';
  if (s < 60) return s + 'sn önce';
  if (s < 3600) return Math.floor(s / 60) + 'dk önce';
  if (s < 86400) return Math.floor(s / 3600) + 'sa önce';
  return Math.floor(s / 86400) + 'g önce';
};
