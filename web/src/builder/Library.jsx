import React, { useRef, useState } from 'react';
import { Search, Upload, RefreshCw, PanelLeftClose, Plus, Film, ListVideo, Clock, Hourglass, Gauge, CloudSun, Newspaper, AlignLeft, Megaphone, Utensils, Table, Store, Contact, QrCode, Smile, Blend, Grid3x3, Square } from 'lucide-react';

const Icons = { Clock, Hourglass, Gauge, CloudSun, Newspaper, AlignLeft, Megaphone, Utensils, Table, Store, Contact, QrCode, Smile, Blend, Grid3x3, Square };
import { fmtDur } from '../api.js';
import { useUploader } from '../pages/Media.jsx';
import { WIDGETS, SHAPES, ANIM_IN, ANIM_OUT, TRANSITIONS, TEMPLATES } from './catalog.js';
import { findClip } from './ops.js';

const TITLES = { media: ['Kütüphane', 'Medya'], web: ['Kütüphane', 'Web sitesi'], playlists: ['Kütüphane', 'Oynatma listeleri'], widgets: [null, "Widget'lar"], templates: [null, 'Şablonlar'], anims: [null, 'Animasyonlar'], transitions: [null, 'Geçişler'], shapes: [null, 'Şekiller'] };
const dragItem = (item) => ({ draggable: true, onDragStart: (e) => { e.dataTransfer.setData('application/x-xp', JSON.stringify(item)); e.dataTransfer.effectAllowed = 'copy'; } });

// Animasyon / geçiş kartlarındaki küçük hareket simgesi
const FX_POS = { none: [25, 25], fade: [25, 25], 'from-bottom': [25, 45], 'from-top': [25, 5], 'from-right': [40, 25], 'from-left': [10, 25], 'to-bottom': [25, 45], 'to-top': [25, 5], 'to-right': [40, 25], 'to-left': [10, 25], 'slide-left': [5, 25], 'slide-right': [45, 25], 'slide-up': [25, 5], 'slide-down': [25, 45] };
const FxIcon = ({ type }) => { const [l, t] = FX_POS[type] || [25, 25]; return <div className="fx"><i style={{ left: l + '%', top: t + '%', width: '50%', height: '50%', opacity: type === 'fade' ? 0.5 : 1 }} /></div>; };

export default function Library({ B }) {
  const { panel, data, sel } = B;
  const [q, setQ] = useState('');
  const [url, setUrl] = useState('https://');
  const [tab, setTab] = useState(data.height > data.width ? 'P' : 'L');
  const file = useRef();
  const up = useUploader(B.reloadMedia);
  const [crumb, title] = TITLES[panel];
  const f = sel && findClip(data, sel);
  const okUrl = /^https?:\/\/\S+\.\S+/.test(url);
  const fx = (field, list) => (
    <div className="cards c4">
      {list.map(([type, label]) => (
        <button key={type} className={'cardbtn' + (f && ((f.clip[field] && f.clip[field].type) || 'none') === type ? ' on' : '')} {...dragItem({ k: 'fx', field, type })}
          onClick={() => sel && B.setFx(sel, field, type)}><FxIcon type={type} />{label}</button>
      ))}
    </div>
  );
  return (
    <div className="bld-lib">
      <div className="pan-h"><span>{crumb && <span className="crumb">{crumb} / </span>}{title}</span><button className="btn ghost icon sm" title="Paneli kapat" onClick={() => B.setPanel(null)}><PanelLeftClose size={13} /></button></div>
      <div className="pan-b">
        {panel === 'media' && <>
          <div className="row" style={{ marginBottom: 9 }}>
            <div className="search"><Search size={13} style={{ top: 7 }} /><input className="input" style={{ height: 28 }} placeholder="Medya ara…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <button className="btn icon sm" title="Yenile" onClick={B.reloadMedia}><RefreshCw size={12} /></button>
            <button className="btn icon sm" title="Yükle" onClick={() => file.current.click()}><Upload size={12} /></button>
            <input ref={file} type="file" multiple hidden accept="image/*,video/*" onChange={(e) => { up.upload(e.target.files); e.target.value = ''; }} />
          </div>
          {up.ui}
          {!B.media.length && <div className="empty" style={{ padding: 20 }}>Kütüphane boş. Yükle düğmesiyle görsel ve video ekleyin.</div>}
          <div className="lib-media">
            {B.media.filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase())).map((m) => (
              <div key={m.id} className="lib-item" title={m.name} {...dragItem({ k: 'media', m })} onClick={() => B.addItem({ k: 'media', m })}>
                {m.thumbSrc ? <img src={m.thumbSrc} alt="" draggable={false} /> : <div className="noimg"><Film size={16} /></div>}
                {m.mime.startsWith('video/') && <em>VİDEO{m.duration ? ' ' + fmtDur(m.duration) : ''}</em>}
                <span className="trunc">{m.name}</span>
              </div>
            ))}
          </div>
        </>}
        {panel === 'web' && <>
          <p className="hint">Ekranda canlı bir web sayfası gösterin: bir pano, menü ekranı veya rezervasyon duvarı.</p>
          <label className="label" style={{ color: 'var(--text)', fontSize: 12.5 }}>Web sitesi URL</label>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && okUrl && B.addItem({ k: 'web', url })} />
          {!okUrl && <div className="err xs">URL http:// veya https:// ile başlamalıdır.</div>}
          {(url.match(/\?/g) || []).length > 1 && <div className="err xs">Adreste birden fazla “?” var. İlk parametre ? ile, sonrakiler &amp; ile eklenir: …/?rotate=270&amp;noshorts</div>}
          <button className="btn primary" style={{ width: '100%', margin: '10px 0' }} disabled={!okUrl} onClick={() => B.addItem({ k: 'web', url })}><Plus size={14} />Web sitesi ekle</button>
          <div className="card small muted" style={{ padding: '9px 10px', borderStyle: 'dashed', cursor: okUrl ? 'grab' : 'default', opacity: okUrl ? 1 : 0.5 }} {...(okUrl ? dragItem({ k: 'web', url }) : {})}>⠿ Ya da yerleştirmek için önizlemeye sürükleyin</div>
          <p className="hint" style={{ marginTop: 12 }}>Not: Bazı siteler başka sayfaların içinde gösterilmeye izin vermez (X-Frame-Options). Böyle bir site ekranda boş görünür.</p>
        </>}
        {panel === 'playlists' && <>
          <p className="hint">Bir oynatma listesini bu listenin içine yerleştirin. İçteki liste değiştiğinde onu kullanan her ekran güncellenir.</p>
          {!B.lists.length && <div className="empty" style={{ padding: 20 }}>Başka oynatma listesi yok.</div>}
          {B.lists.map((p) => (
            <div key={p.id} className="card row" style={{ padding: '8px 10px', marginBottom: 7, cursor: 'pointer' }} {...dragItem({ k: 'playlist', id: p.id, name: p.name, duration: p.duration })} onClick={() => B.addItem({ k: 'playlist', id: p.id, name: p.name, duration: p.duration })}>
              <ListVideo size={15} className="muted" /><b className="grow trunc">{p.name}</b><span className="muted xs">{fmtDur(p.duration)}</span>
            </div>
          ))}
        </>}
        {panel === 'widgets' && <>
          <div className="search" style={{ marginBottom: 2 }}><Search size={13} style={{ top: 7 }} /><input className="input" style={{ height: 28 }} placeholder="Widget ara…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {[...new Set(WIDGETS.map((w) => w.cat))].map((cat) => {
            const ws = WIDGETS.filter((w) => w.cat === cat && (!q || w.label.toLowerCase().includes(q.toLowerCase())));
            if (!ws.length) return null;
            return <div key={cat}><div className="sec-t">{cat}</div><div className="cards">{ws.map((w) => { const Icon = Icons[w.icon] || Icons.Square; return <button key={w.kind} className="cardbtn" {...dragItem({ k: 'widget', def: w })} onClick={() => B.addItem({ k: 'widget', def: w })}><span className="ic"><Icon size={14} /></span>{w.label}</button>; })}</div></div>;
          })}
        </>}
        {panel === 'shapes' && <>
          <p className="hint">Tıklayarak ekleyin ya da soldaki dikdörtgen/elips aracıyla doğrudan sahneye çizin.</p>
          <div className="cards">{SHAPES.map(([shape, label]) => <button key={shape} className="cardbtn" {...dragItem({ k: 'shape', shape })} onClick={() => B.addItem({ k: 'shape', shape })}><span className="ic"><ShapeIcon shape={shape} /></span>{label}</button>)}</div>
        </>}
        {panel === 'templates' && <>
          <div className="seg full" style={{ marginBottom: 4 }}><button className={tab === 'L' ? 'on' : ''} onClick={() => setTab('L')}>Yatay</button><button className={tab === 'P' ? 'on' : ''} onClick={() => setTab('P')}>Dikey</button></div>
          {(tab === 'P') !== (data.height > data.width) && <p className="hint" style={{ marginTop: 8 }}>Bu liste {data.height > data.width ? 'dikey' : 'yatay'}. Şablon listenin yönüne uyarlanarak eklenir.</p>}
          {[...new Set(TEMPLATES.map((t) => t.cat))].map((cat) => (
            <div key={cat}><div className="sec-t">{cat}</div>
              <div className={'cards ' + (tab === 'P' ? 'c4' : 'c2')}>{TEMPLATES.filter((t) => t.cat === cat).map((t) => (
                <button key={t.id} className="tplbtn" {...dragItem({ k: 'template', tpl: t })} onClick={() => B.addItem({ k: 'template', tpl: t })}>
                  <div className="tp" style={{ aspectRatio: tab === 'P' ? '9/16' : '16/9' }}>
                    {((tab === 'P' && t.P) || t.L).map(([type, r, p], i) => <i key={i} style={{ left: r[0] * 100 + '%', top: r[1] * 100 + '%', width: r[2] * 100 + '%', height: r[3] * 100 + '%', background: type === 'image' ? '#cbd5e1' : type === 'shape' ? p.fill : type === 'text' ? 'transparent' : p.bg || (p.from ? `linear-gradient(135deg,${p.from},${p.to})` : 'rgba(0,0,0,.25)'), outline: type === 'image' ? '1px solid #fff' : 'none', borderTop: type === 'text' ? `3px solid ${p.color}` : undefined, borderRadius: type === 'text' ? 0 : 2 }} />)}
                  </div>{t.label}
                </button>
              ))}</div></div>
          ))}
        </>}
        {panel === 'anims' && <>
          <p className="hint">Zaman çizelgesindeki veya önizlemedeki bir klibin üzerine sürükleyin ya da klipleri seçip birine tıklayın.</p>
          <div className="sec-t">Giriş</div>{fx('animIn', ANIM_IN)}
          <div className="sec-t">Çıkış</div>{fx('animOut', ANIM_OUT)}
          {!sel && <p className="hint" style={{ marginTop: 12 }}>Önce bir klip seçin.</p>}
        </>}
        {panel === 'transitions' && <>
          <p className="hint">Zaman çizelgesinde iki klibin arasına ya da bir klibin başına sürükleyin. Klipleri seçip bir karta da tıklayabilirsiniz.</p>
          {fx('transition', TRANSITIONS)}
          {!sel && <p className="hint" style={{ marginTop: 12 }}>Önce bir klip seçin. Geçiş, seçili klibin başlangıcına uygulanır.</p>}
        </>}
      </div>
    </div>
  );
}

const SH = { rect: null, ellipse: '50%', triangle: 'polygon(50% 0,100% 100%,0 100%)', diamond: 'polygon(50% 0,100% 50%,50% 100%,0 50%)', star: 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)', arrow: 'polygon(0 30%,60% 30%,60% 0,100% 50%,60% 100%,60% 70%,0 70%)' };
const ShapeIcon = ({ shape }) => <span style={{ width: 14, height: 14, background: 'currentColor', display: 'block', borderRadius: shape === 'ellipse' ? '50%' : 2, clipPath: shape !== 'ellipse' && SH[shape] ? SH[shape] : undefined }} />;
