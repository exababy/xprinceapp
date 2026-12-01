// Ortak sahne motoru: hem editör önizlemesi hem de oynatıcı (web + APK) bunu kullanır.
// Zamana bağlı ve deterministiktir: update(t) hangi anda çağrılırsa o anın karesini kurar.
import qrcode from 'qrcode-generator';

const CSS = `
.xs-stage{position:relative;overflow:hidden;transform-origin:0 0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
.xs-clip{position:absolute;overflow:hidden;box-sizing:border-box;will-change:transform,opacity}
.xs-clip>img,.xs-clip>video,.xs-clip>iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:transparent}
.xs-ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(45deg,#e5e7eb,#e5e7eb 12px,#eef0f3 12px,#eef0f3 24px);color:#6b7280;font-weight:600;text-align:center}
.xs-text{position:absolute;inset:0;display:flex;white-space:pre-wrap;word-break:break-word;box-sizing:border-box}
.xs-w{position:absolute;inset:0;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;line-height:1.25}
.xs-w *{box-sizing:border-box}
.xs-clock{align-items:center;text-align:center}
.xs-clock b{font-size:1em;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.02em;line-height:1}
.xs-clock span{font-size:.28em;opacity:.8;margin-top:.35em}
.xs-ticker{flex-direction:row;align-items:center;justify-content:flex-start;white-space:nowrap}
.xs-ticker>div{display:inline-block;padding-left:100%;animation:xs-marquee linear infinite;font-weight:600}
@keyframes xs-marquee{from{transform:translateX(0)}to{transform:translateX(-100%)}}
.xs-cd{align-items:center;text-align:center}
.xs-cd h4{margin:0 0 .5em;font-size:.42em;font-weight:600;opacity:.85}
.xs-cd .r{display:flex;gap:.3em}
.xs-cd .c{background:rgba(127,127,127,.18);border-radius:.14em;padding:.18em .28em;min-width:1.6em}
.xs-cd .c b{display:block;font-size:1em;font-variant-numeric:tabular-nums;line-height:1.05}
.xs-cd .c i{display:block;font-size:.2em;font-style:normal;opacity:.7;text-transform:uppercase;letter-spacing:.08em}
.xs-prog{padding:1em}
.xs-prog .t{display:flex;justify-content:space-between;font-weight:600;margin-bottom:.5em}
.xs-prog .b{height:.9em;border-radius:1em;background:rgba(127,127,127,.25);overflow:hidden}
.xs-prog .b>i{display:block;height:100%;border-radius:1em}
.xs-card{padding:1.4em;justify-content:flex-start}
.xs-card h3{margin:0 0 .6em;font-size:1.7em;line-height:1.1;font-weight:800}
.xs-card .tag{display:inline-block;align-self:flex-start;font-size:.75em;font-weight:700;letter-spacing:.12em;padding:.3em .8em;border-radius:2em;margin-bottom:.9em;text-transform:uppercase}
.xs-card p{margin:0;font-size:1.05em;white-space:pre-wrap;opacity:.9}
.xs-menu .cols{column-gap:2em;flex:1;min-height:0}
.xs-menu .sec{break-inside:avoid;margin-bottom:1em}
.xs-menu .sec h5{margin:0 0 .35em;font-size:.95em;letter-spacing:.08em;text-transform:uppercase;padding:.25em .5em;border-radius:.2em}
.xs-menu .it{display:flex;align-items:baseline;gap:.5em;padding:.14em .5em}
.xs-menu .it u{flex:1;border-bottom:1px dotted currentColor;opacity:.3;text-decoration:none;transform:translateY(-.25em)}
.xs-menu .it b{font-weight:700;white-space:nowrap}
.xs-menu .it small{display:block;font-size:.72em;opacity:.65}
.xs-table table{width:100%;border-collapse:collapse}
.xs-table th,.xs-table td{padding:.45em .7em;text-align:left;border-bottom:1px solid rgba(127,127,127,.3)}
.xs-table th{font-size:.85em;text-transform:uppercase;letter-spacing:.06em}
.xs-rows .row{display:flex;justify-content:space-between;gap:1em;padding:.4em .2em;border-bottom:1px solid rgba(127,127,127,.25)}
.xs-rows .row.on{font-weight:800}
.xs-rows .row em{font-style:normal;width:1.6em;display:inline-block}
.xs-weather{flex-direction:row;align-items:center;gap:1em;padding:1em}
.xs-weather .ic{font-size:3.4em;line-height:1}
.xs-weather .tp{font-size:3em;font-weight:800;line-height:1}
.xs-weather .ds{opacity:.8}
.xs-weather .fc{display:flex;gap:1em;margin-left:auto;text-align:center;font-size:.8em}
.xs-weather .fc b{display:block;font-size:1.5em}
.xs-news{padding:1em 1.2em}
.xs-news .src{font-size:.7em;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin-bottom:.5em}
.xs-news .hl{font-size:1.5em;font-weight:700;line-height:1.2;animation:xs-fade .6s ease}
@keyframes xs-fade{from{opacity:0;transform:translateY(.4em)}to{opacity:1;transform:none}}
.xs-qr{align-items:center;padding:.6em;gap:.5em}
.xs-qr .q{flex:1;min-height:0;aspect-ratio:1;max-width:100%;background:#fff;border-radius:.4em;padding:.4em;display:flex}
.xs-qr .q svg{width:100%;height:100%}
.xs-qr span{font-weight:600;text-align:center}
.xs-icon{align-items:center;line-height:1}
.xs-grad-anim{background-size:300% 300%!important;animation:xs-grad 12s ease infinite}
@keyframes xs-grad{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
`;

let cssDone = false;
export function injectCss() {
  if (cssDone || typeof document === 'undefined') return;
  cssDone = true;
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.appendChild(s);
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (p) => 1 - Math.pow(1 - clamp(p), 3);
const h = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const pad = (n) => String(n).padStart(2, '0');

export function playlistDuration(data) {
  let d = 0;
  for (const l of (data && data.layers) || []) for (const c of l.clips) d = Math.max(d, c.start + c.duration);
  return Math.round(d * 100) / 100;
}

export function mediaUrls(data, out = new Set()) {
  for (const l of (data && data.layers) || [])
    for (const c of l.clips) if ((c.type === 'image' || c.type === 'video') && c.props && c.props.src) out.add(c.props.src);
  return out;
}

const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const WMO = (c) =>
  c === 0 ? ['☀️', 'Açık'] : c <= 2 ? ['🌤️', 'Az bulutlu'] : c === 3 ? ['☁️', 'Bulutlu'] : c <= 48 ? ['🌫️', 'Sisli']
  : c <= 57 ? ['🌦️', 'Çisenti'] : c <= 67 ? ['🌧️', 'Yağmurlu'] : c <= 77 ? ['🌨️', 'Karlı'] : c <= 82 ? ['🌧️', 'Sağanak']
  : c <= 86 ? ['🌨️', 'Kar sağanağı'] : ['⛈️', 'Fırtına'];

// "a | b | c" satırlarını hücrelere ayırır
const rows = (txt) => String(txt || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split('|').map((s) => s.trim()));

/* ---------------- Widget'lar ---------------- */
// Her widget: build(el, props, ctx) -> isteğe bağlı temizleme fonksiyonu. fit(w,h) -> temel yazı boyutu (px).
const every = (ms, fn) => { fn(); const i = setInterval(fn, ms); return () => clearInterval(i); };

const WIDGETS = {
  clock: {
    fit: (w, hh) => Math.min(hh * 0.5, w * 0.2),
    build(el, p) {
      el.classList.add('xs-clock');
      const b = h('b'), s = h('span');
      el.append(b);
      if (p.showDate !== false) el.append(s);
      return every(1000, () => {
        const d = new Date();
        let hr = d.getHours(), suf = '';
        if (p.h12) { suf = hr >= 12 ? ' PM' : ' AM'; hr = hr % 12 || 12; }
        b.textContent = pad(hr) + ':' + pad(d.getMinutes()) + (p.seconds ? ':' + pad(d.getSeconds()) : '') + suf;
        s.textContent = d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + DAYS[d.getDay()];
      });
    },
  },
  countdown: {
    fit: (w, hh) => Math.min(hh * 0.3, w * 0.11),
    build(el, p) {
      el.classList.add('xs-cd');
      if (p.label) el.append(h('h4', '', p.label));
      const r = h('div', 'r');
      el.append(r);
      const cells = ['Gün', 'Saat', 'Dk', 'Sn'].map((n) => { const c = h('div', 'c'); const b = h('b'); c.append(b, h('i', '', n)); r.append(c); return b; });
      const target = new Date(p.target || Date.now() + 864e5).getTime();
      return every(1000, () => {
        let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
        const v = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
        cells.forEach((c, i) => (c.textContent = pad(v[i])));
      });
    },
  },
  progress: {
    fit: (w, hh) => Math.min(hh * 0.22, w * 0.05),
    build(el, p) {
      el.classList.add('xs-prog');
      const max = Number(p.max) || 100, val = clamp(Number(p.value) || 0, 0, max);
      const t = h('div', 't');
      t.append(h('span', '', p.label || ''), h('span', '', Math.round((val / max) * 100) + '%'));
      const b = h('div', 'b'), i = h('i');
      i.style.width = (val / max) * 100 + '%';
      i.style.background = p.accent || '#f97316';
      b.append(i);
      el.append(t, b);
    },
  },
  ticker: {
    fit: (w, hh) => hh * 0.5,
    build(el, p) {
      el.classList.add('xs-ticker');
      const d = h('div', '', String(p.text || '').replace(/\n/g, '   •   '));
      const speed = Number(p.speed) || 50;
      d.style.animationDuration = Math.max(6, ((p.text || '').length * 0.22 + 8) * (50 / speed)) + 's';
      el.append(d);
    },
  },
  announcement: {
    build(el, p) {
      el.classList.add('xs-card');
      if (p.tag) { const t = h('div', 'tag', p.tag); t.style.background = p.accent || '#f97316'; t.style.color = p.accentText || '#fff'; el.append(t); }
      el.append(h('h3', '', p.title || ''), h('p', '', p.body || ''));
      if (p.center) { el.style.justifyContent = 'center'; }
    },
  },
  menu: {
    fit: (w, hh) => Math.min(w, hh) / 34,
    build(el, p) {
      el.classList.add('xs-card', 'xs-menu');
      if (p.title) { const t = h('h3', '', p.title); t.style.textAlign = 'center'; t.style.color = p.accent || ''; el.append(t); }
      const cols = h('div', 'cols');
      cols.style.columnCount = Number(p.columns) || 1;
      let sec = null;
      for (const line of String(p.items || '').split('\n')) {
        const l = line.trim();
        if (!l) continue;
        if (l[0] === '#') {
          sec = h('div', 'sec');
          const t = h('h5', '', l.replace(/^#+\s*/, ''));
          t.style.background = p.accent || '#b91c1c'; t.style.color = p.accentText || '#fff';
          sec.append(t); cols.append(sec);
          continue;
        }
        if (!sec) { sec = h('div', 'sec'); cols.append(sec); }
        const [name, price, desc] = l.split('|').map((s) => s.trim());
        const it = h('div', 'it'), n = h('span', '', name);
        if (desc) n.append(h('small', '', desc));
        it.append(n, h('u'), h('b', '', price || ''));
        sec.append(it);
      }
      el.append(cols);
    },
  },
  table: {
    fit: (w, hh) => Math.min(w, hh) / 26,
    build(el, p) {
      el.classList.add('xs-card', 'xs-table');
      if (p.title) el.append(h('h3', '', p.title));
      const t = h('table'), rs = rows(p.rows);
      rs.forEach((r, i) => {
        const tr = h('tr');
        r.forEach((c) => { const td = h(i === 0 && p.header !== false ? 'th' : 'td', '', c); if (i === 0 && p.header !== false) td.style.color = p.accent || ''; tr.append(td); });
        t.append(tr);
      });
      el.append(t);
    },
  },
  hours: {
    fit: (w, hh) => Math.min(w, hh) / 22,
    build(el, p) {
      el.classList.add('xs-card', 'xs-rows');
      if (p.title) el.append(h('h3', '', p.title));
      const today = DAYS[new Date().getDay()].toLowerCase();
      for (const r of rows(p.rows)) {
        const row = h('div', 'row' + (r[0] && r[0].toLowerCase() === today ? ' on' : ''));
        if (row.classList.contains('on')) row.style.color = p.accent || '';
        row.append(h('span', '', r[0] || ''), h('span', '', r[1] || ''));
        el.append(row);
      }
    },
  },
  contact: {
    fit: (w, hh) => Math.min(w, hh) / 22,
    build(el, p) {
      el.classList.add('xs-card', 'xs-rows');
      if (p.title) el.append(h('h3', '', p.title));
      [['📞', p.phone], ['✉️', p.email], ['🌐', p.web], ['📍', p.address], ['📷', p.instagram]].forEach(([ic, v]) => {
        if (!v) return;
        const row = h('div', 'row');
        row.style.justifyContent = 'flex-start';
        row.append(h('em', '', ic), h('span', '', v));
        el.append(row);
      });
    },
  },
  qr: {
    fit: (w, hh) => Math.min(w, hh) / 12,
    build(el, p) {
      el.classList.add('xs-qr');
      const q = h('div', 'q');
      try {
        const qr = qrcode(0, 'M');
        qr.addData(p.url || 'https://example.com');
        qr.make();
        q.innerHTML = qr.createSvgTag({ scalable: true, margin: 1 });
      } catch (e) { q.textContent = 'QR'; }
      el.append(q);
      if (p.label) el.append(h('span', '', p.label));
    },
  },
  icon: {
    fit: (w, hh) => Math.min(w, hh) * 0.8,
    build(el, p) { el.classList.add('xs-icon'); el.append(h('span', '', p.icon || '⭐')); },
  },
  gradient: {
    build(el, p) {
      const a = p.from || '#f97316', b = p.to || '#7c3aed';
      el.style.background = p.radial ? `radial-gradient(circle, ${a}, ${b})` : `linear-gradient(${Number(p.angle) || 135}deg, ${a}, ${b}${p.animated ? ', ' + a : ''})`;
      if (p.animated) el.classList.add('xs-grad-anim');
    },
  },
  pattern: {
    build(el, p) {
      const c = p.fg || '#d1d5db', s = Number(p.size) || 40;
      const img = {
        dots: `radial-gradient(${c} 18%, transparent 20%)`,
        stripes: `repeating-linear-gradient(45deg, ${c} 0, ${c} ${s / 4}px, transparent ${s / 4}px, transparent ${s / 2}px)`,
        grid: `linear-gradient(${c} 2px, transparent 2px), linear-gradient(90deg, ${c} 2px, transparent 2px)`,
        checker: `conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0)`,
      }[p.pattern || 'dots'];
      el.style.backgroundImage = img;
      if (p.pattern !== 'stripes') el.style.backgroundSize = `${s}px ${s}px`;
    },
  },
  weather: {
    fit: (w, hh) => Math.min(hh * 0.22, w * 0.05),
    build(el, p, ctx) {
      el.classList.add('xs-weather');
      el.textContent = '…';
      let dead = false;
      const load = () => ctx.fetchJson('/api/widgets/weather?city=' + encodeURIComponent(p.city || 'İstanbul')).then((d) => {
        if (dead || !d || d.error) return;
        el.textContent = '';
        const [ic, ds] = WMO(d.code);
        const mid = h('div');
        mid.append(h('div', 'tp', Math.round(d.temp) + '°'), h('div', 'ds', (d.city || p.city) + ' • ' + ds));
        el.append(h('div', 'ic', ic), mid);
        if (p.forecast !== false && d.days) {
          const fc = h('div', 'fc');
          d.days.slice(1, 4).forEach((x) => { const c = h('div'); c.append(h('span', '', DAYS[new Date(x.date).getDay()].slice(0, 3)), h('b', '', WMO(x.code)[0]), h('span', '', Math.round(x.max) + '° / ' + Math.round(x.min) + '°')); fc.append(c); });
          el.append(fc);
        }
      }).catch(() => {});
      load();
      const i = setInterval(load, 15 * 60000);
      return () => { dead = true; clearInterval(i); };
    },
  },
  news: {
    fit: (w, hh) => Math.min(hh * 0.16, w * 0.035),
    build(el, p, ctx) {
      el.classList.add('xs-news');
      const src = h('div', 'src', p.label || 'HABERLER'), hl = h('div', 'hl', '…');
      src.style.color = p.accent || '#f97316';
      el.append(src, hl);
      let items = [], dead = false, last = -1;
      const load = () => ctx.fetchJson('/api/widgets/rss?url=' + encodeURIComponent(p.url || '')).then((d) => { if (!dead && d && d.items) items = d.items; }).catch(() => {});
      load();
      const i1 = setInterval(load, 10 * 60000);
      const i2 = setInterval(() => {
        if (!items.length) return;
        const i = Math.floor(Date.now() / ((Number(p.interval) || 8) * 1000)) % items.length;
        if (i === last) return;
        last = i;
        hl.textContent = items[i].title;
        hl.style.animation = 'none'; void hl.offsetWidth; hl.style.animation = '';
      }, 500);
      return () => { dead = true; clearInterval(i1); clearInterval(i2); };
    },
  },
};

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const SHAPE_CLIP = {
  triangle: 'polygon(50% 0, 100% 100%, 0 100%)',
  diamond: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
  star: 'polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
  arrow: 'polygon(0 30%, 60% 30%, 60% 0, 100% 50%, 60% 100%, 60% 70%, 0 70%)',
};

/* ---------------- Sahne ---------------- */
export class Stage {
  // opts: { resolveUrl(src), fetchJson(path), getPlaylist(id) -> {data}, muted, editor, depth }
  constructor(root, opts = {}) {
    injectCss();
    this.root = root;
    this.opts = opts;
    this.els = new Map();
    root.classList.add('xs-stage');
  }

  setData(data) {
    this.data = data;
    const s = this.root.style;
    s.width = data.width + 'px';
    s.height = data.height + 'px';
    s.background = data.background || '#000';
  }

  url(src) {
    if (!src) return '';
    return this.opts.resolveUrl ? this.opts.resolveUrl(src) : src;
  }

  destroy() {
    for (const el of this.els.values()) this.dispose(el);
    this.els.clear();
  }

  dispose(el) {
    try { if (el._cleanup) el._cleanup(); } catch (e) {}
    if (el._video) { try { el._video.pause(); el._video.removeAttribute('src'); el._video.load(); } catch (e) {} }
    if (el._stage) el._stage.destroy();
    el.remove();
  }

  // t anında görünür olan klipler (editör seçim katmanı da kullanır)
  activeClips(t) {
    const out = [];
    (this.data.layers || []).forEach((layer, li) => {
      if (layer.visible === false) return;
      for (const c of layer.clips) if (t >= c.start && t < c.start + c.duration) out.push({ c, li });
    });
    return out;
  }

  update(t, playing) {
    const data = this.data;
    if (!data) return;
    const want = new Map();
    (data.layers || []).forEach((layer, li) => {
      if (layer.visible === false) return;
      for (const c of layer.clips) {
        if (t < c.start || t >= c.start + c.duration) continue;
        want.set(c.id, { c, li, mode: 'in' });
        const tr = c.transition;
        if (tr && tr.type && tr.type !== 'none' && t < c.start + tr.dur) {
          const prev = layer.clips.find((o) => o !== c && Math.abs(o.start + o.duration - c.start) < 0.05);
          if (prev && !want.has(prev.id)) want.set(prev.id, { c: prev, li, mode: 'out', tr, p: (t - c.start) / tr.dur });
        }
      }
    });
    for (const [id, el] of this.els) {
      if (!want.has(id)) { this.dispose(el); this.els.delete(id); }
    }
    for (const [id, w] of want) {
      let el = this.els.get(id);
      const sig = w.c.type + JSON.stringify(w.c.props || {});
      if (el && el._sig !== sig) { this.dispose(el); el = null; }
      if (!el) {
        el = this.create(w.c);
        el._sig = sig;
        el.dataset.clip = id;
        this.els.set(id, el);
        this.root.appendChild(el);
      }
      this.apply(el, w, t, playing);
    }
  }

  apply(el, w, t, playing) {
    const c = w.c, W = this.data.width, H = this.data.height;
    let op = c.opacity == null ? 1 : c.opacity, tx = 0, ty = 0;
    const local = t - c.start, remain = c.start + c.duration - t;
    if (w.mode === 'out') {
      const p = ease(w.p), k = w.tr.type;
      if (k === 'slide-left') tx = -p * W; else if (k === 'slide-right') tx = p * W;
      else if (k === 'slide-up') ty = -p * H; else if (k === 'slide-down') ty = p * H;
    } else {
      const tr = c.transition;
      if (tr && tr.type && tr.type !== 'none' && local < tr.dur) {
        const p = ease(local / tr.dur), k = tr.type;
        if (k === 'fade') op *= p; else if (k === 'slide-left') tx = (1 - p) * W; else if (k === 'slide-right') tx = -(1 - p) * W;
        else if (k === 'slide-up') ty = (1 - p) * H; else if (k === 'slide-down') ty = -(1 - p) * H;
      }
      const ai = c.animIn;
      if (ai && ai.type && ai.type !== 'none' && local < ai.dur) {
        const p = ease(local / ai.dur), k = ai.type;
        if (k === 'fade') op *= p; else if (k === 'from-bottom') ty += (1 - p) * (H - c.y); else if (k === 'from-top') ty -= (1 - p) * (c.y + c.h);
        else if (k === 'from-right') tx += (1 - p) * (W - c.x); else if (k === 'from-left') tx -= (1 - p) * (c.x + c.w);
      }
      const ao = c.animOut;
      if (ao && ao.type && ao.type !== 'none' && remain < ao.dur) {
        const p = 1 - ease(remain / ao.dur) , k = ao.type;
        if (k === 'fade') op *= 1 - p; else if (k === 'to-bottom') ty += p * (H - c.y); else if (k === 'to-top') ty -= p * (c.y + c.h);
        else if (k === 'to-right') tx += p * (W - c.x); else if (k === 'to-left') tx -= p * (c.x + c.w);
      }
    }
    const css = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;opacity:${op.toFixed(3)};z-index:${w.li * 2 + (w.mode === 'in' ? 1 : 0)};border-radius:${c.radius || 0}px;transform:translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) rotate(${c.rotation || 0}deg)`;
    if (el._css !== css) { el._css = css; el.style.cssText = css; }
    const size = c.w + 'x' + c.h;
    if (el._size !== size) { el._size = size; if (el._layout) el._layout(c); }

    const v = el._video;
    if (v && w.mode === 'in') {
      let want = local + ((c.props && c.props.trimStart) || 0);
      if (isFinite(v.duration) && v.duration > 0) want = want % v.duration;
      // Oynarken sık sık konum atlatmak yavaş cihazlarda videoyu sürekli arabelleğe düşürür:
      // yalnızca fark büyükse, video atlama yapmıyorken ve en fazla 8 saniyede bir eşitle.
      const drift = Math.abs(v.currentTime - want), nowMs = Date.now();
      if (!playing) { if (v.readyState >= 1 && drift > 0.08) { try { v.currentTime = want; } catch (e) {} } }
      else if (v.readyState >= 2 && !v.seeking && drift > 2 && nowMs - (el._seekAt || 0) > 8000) { el._seekAt = nowMs; try { v.currentTime = want; } catch (e) {} }
      // Bekçi: video oynuyor olması gerekirken 10 sn ilerlemediyse bildir ve eşitlemeden baştan yüklemeyi dene
      if (playing) {
        if (v.currentTime !== el._lastT) { el._lastT = v.currentTime; el._moved = nowMs; }
        else if (nowMs - (el._moved || (el._moved = nowMs)) > 10000 && (el._retries || 0) < 3) {
          el._retries = (el._retries || 0) + 1; el._moved = nowMs; el._seekAt = nowMs + 3600000; // bu klipte artık konum atlatma
          if (this.opts.onMediaIssue) this.opts.onMediaIssue({ clip: c.name, src: c.props.src, code: 'stall', state: v.readyState, net: v.networkState });
          try { v.load(); } catch (e) {}
        }
      }
      if (playing && v.paused) {
        const pr = v.play();
        if (pr && pr.catch) pr.catch(() => { if (!v.muted) { v.muted = true; v.play().catch(() => {}); } });
      } else if (!playing && !v.paused) v.pause();
    }
    if (el._stage && w.mode === 'in') {
      const d = el._stageDur || 0;
      el._stage.update(d > 0 ? local % d : 0, playing);
    }
  }

  create(c) {
    const el = h('div', 'xs-clip');
    const p = c.props || {}, o = this.opts;
    if (c.type === 'image' || c.type === 'video') {
      if (!p.src) {
        const ph = h('div', 'xs-ph', o.editor ? (c.type === 'image' ? 'Görsel seçin' : 'Video seçin') : '');
        el._layout = (cc) => (ph.style.fontSize = Math.min(cc.w, cc.h) / 10 + 'px');
        el.append(ph);
      } else if (c.type === 'image') {
        const img = h('img');
        img.src = this.url(p.src);
        img.style.objectFit = p.fit || 'cover';
        img.draggable = false;
        el.append(img);
      } else {
        const v = h('video');
        v.muted = !!(o.muted || p.muted);
        v.volume = p.volume == null ? 1 : clamp(p.volume);
        v.loop = true;
        v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.preload = 'auto';
        v.poster = BLANK; // Android WebView'un varsayılan "oynat" kapak görüntüsünü gizler
        v.style.objectFit = p.fit || 'cover';
        v.src = this.url(p.src);
        v.addEventListener('error', () => { if (o.onMediaIssue) o.onMediaIssue({ clip: c.name, src: p.src, code: v.error ? v.error.code : 0, msg: v.error && v.error.message }); });
        el._video = v;
        el.append(v);
      }
    } else if (c.type === 'web') {
      if (p.url) {
        const f = h('iframe');
        f.src = p.url;
        f.setAttribute('allow', 'autoplay; fullscreen; encrypted-media');
        f.setAttribute('scrolling', 'no');
        if (o.editor) f.style.pointerEvents = 'none';
        if (p.zoom && p.zoom !== 1) { f.style.width = 100 / p.zoom + '%'; f.style.height = 100 / p.zoom + '%'; f.style.transform = `scale(${p.zoom})`; f.style.transformOrigin = '0 0'; }
        el.append(f);
      }
      el.style.background = '#fff';
    } else if (c.type === 'playlist') {
      const depth = o.depth || 0;
      const sub = depth < 3 && o.getPlaylist ? o.getPlaylist(p.playlistId) : null;
      if (sub && sub.data) {
        const inner = h('div');
        inner.style.position = 'absolute';
        const st = new Stage(inner, Object.assign({}, o, { depth: depth + 1 }));
        st.setData(sub.data);
        el._stage = st;
        el._stageDur = playlistDuration(sub.data);
        el._layout = (cc) => {
          const s = Math.min(cc.w / sub.data.width, cc.h / sub.data.height);
          inner.style.transform = `scale(${s})`;
          inner.style.left = (cc.w - sub.data.width * s) / 2 + 'px';
          inner.style.top = (cc.h - sub.data.height * s) / 2 + 'px';
        };
        el.append(inner);
      } else if (o.editor) el.append(h('div', 'xs-ph', 'Oynatma listesi'));
    } else if (c.type === 'text') {
      const d = h('div', 'xs-text', p.text || '');
      const s = d.style;
      s.fontSize = (p.size || 80) + 'px';
      s.color = p.color || '#fff';
      s.fontWeight = p.weight || 700;
      s.fontFamily = p.font || 'inherit';
      s.fontStyle = p.italic ? 'italic' : 'normal';
      s.textAlign = p.align || 'center';
      s.justifyContent = { left: 'flex-start', center: 'center', right: 'flex-end' }[p.align || 'center'];
      s.alignItems = { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[p.valign || 'middle'];
      s.lineHeight = p.lineHeight || 1.2;
      s.letterSpacing = (p.spacing || 0) + 'px';
      s.background = p.bg || 'transparent';
      s.padding = (p.padding || 0) + 'px';
      if (p.shadow) s.textShadow = '0 4px 18px rgba(0,0,0,.55)';
      el.append(d);
    } else if (c.type === 'shape') {
      const d = h('div');
      d.style.cssText = 'position:absolute;inset:0;box-sizing:border-box';
      d.style.background = p.fill || '#f97316';
      const k = p.shape || 'rect';
      if (k === 'ellipse') d.style.borderRadius = '50%';
      else if (SHAPE_CLIP[k]) d.style.clipPath = SHAPE_CLIP[k];
      else d.style.borderRadius = 'inherit';
      if (p.strokeWidth && !SHAPE_CLIP[k]) d.style.border = `${p.strokeWidth}px solid ${p.stroke || '#000'}`;
      if (k === 'ellipse') el.style.overflow = 'visible';
      el.append(d);
    } else if (c.type === 'widget') {
      const def = WIDGETS[p.kind];
      const d = h('div', 'xs-w');
      d.style.color = p.color || '#fff';
      if (p.bg) d.style.background = p.bg;
      el.append(d);
      if (def) {
        const ctx = { fetchJson: o.fetchJson || (() => Promise.reject(new Error('no fetch'))) };
        try { el._cleanup = def.build(d, p, ctx) || null; } catch (e) { d.textContent = '!'; }
        const fit = def.fit || ((w, hh) => Math.min(w, hh) / 20);
        el._layout = (cc) => (d.style.fontSize = fit(cc.w, cc.h) * (Number(p.scale) || 1) + 'px');
      }
    }
    return el;
  }
}

/* ---------------- Zamanlama çözümü (oynatıcı + panel ortak) ---------------- */
const toMin = (s) => { const [a, b] = String(s || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0); };

// rules: [{playlistId, days:[0..6] (0=Pazar), start:'HH:MM', end:'HH:MM', priority, dateFrom, dateTo, enabled}]
export function resolveSchedule(schedule, now = new Date()) {
  if (!schedule) return null;
  const day = now.getDay(), min = now.getHours() * 60 + now.getMinutes();
  const ymd = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  let best = null;
  for (const r of schedule.rules || []) {
    if (r.enabled === false || !r.playlistId) continue;
    if (r.dateFrom && ymd < r.dateFrom) continue;
    if (r.dateTo && ymd > r.dateTo) continue;
    const s = toMin(r.start), e = toMin(r.end || '24:00') || 1440;
    let on;
    if (e > s) on = (r.days || []).includes(day) && min >= s && min < e;
    else on = ((r.days || []).includes(day) && min >= s) || ((r.days || []).includes((day + 6) % 7) && min < e); // gece yarısını aşan kural
    if (!on) continue;
    if (!best || (r.priority || 0) > (best.priority || 0)) best = r;
  }
  return best ? best.playlistId : schedule.defaultPlaylistId || null;
}
