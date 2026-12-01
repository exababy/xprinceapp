import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ListVideo, CircleHelp, MonitorUp, Save, MousePointer2, Hand, Type, Square, Circle, Shapes, Film, Globe, LayoutDashboard, LayoutTemplate, Sparkles, ArrowLeftRight, X } from 'lucide-react';
import { api } from '../api.js';
import { playlistDuration } from '../../../shared/render.js';
import { Modal, toast, toastErr, useLoad } from '../ui.jsx';
import { SendModal } from '../modals.jsx';
import Preview from '../Preview.jsx';
import { makeClip, fullRect, widgetClip, templateClips, uid } from './catalog.js';
import { createClock, findClip, settle, isFree, layerEnd, newLayer, overlayLayer, splitClip, round2 } from './ops.js';
import StageView from './StageView.jsx';
import Timeline from './Timeline.jsx';
import Library from './Library.jsx';
import Props from './Props.jsx';


const TOOLS = [
  ['tool', 'select', 'Seç (V)', MousePointer2], ['tool', 'hand', 'Kaydır (H)', Hand], ['tool', 'text', 'Yazı (T)', Type], ['tool', 'rect', 'Dikdörtgen (R)', Square], ['tool', 'ellipse', 'Elips (O)', Circle], ['panel', 'shapes', 'Şekiller', Shapes],
  null,
  ['panel', 'media', 'Medya', Film], ['panel', 'web', 'Web sitesi', Globe], ['panel', 'playlists', 'Oynatma listeleri', ListVideo], ['panel', 'widgets', "Widget'lar", LayoutDashboard], ['panel', 'templates', 'Şablonlar', LayoutTemplate], ['panel', 'anims', 'Animasyonlar', Sparkles], ['panel', 'transitions', 'Geçişler', ArrowLeftRight],
];

export default function Builder() {
  const { id } = useParams();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [data, setDataState] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [sel, setSel] = useState(null);
  const [tool, setTool] = useState('select');
  const [panel, setPanel] = useState('media');
  const [send, setSend] = useState(false);
  const [full, setFull] = useState(false);
  const [help, setHelp] = useState(false);
  const [media, reloadMedia] = useLoad(() => api('/media'));
  const [lists] = useLoad(() => api('/playlists?full=1'));
  const clock = useMemo(createClock, []);
  const dataRef = useRef(null);
  const hist = useRef({ past: [], future: [] });
  const clip = useRef(null);
  const [, bump] = useState(0);

  useEffect(() => {
    api('/playlists/' + id).then((p) => { setName(p.name); dataRef.current = p.data; setDataState(p.data); }).catch(() => nav('/dashboard/playlists'));
    return () => clock.pause();
  }, [id]);
  useEffect(() => {
    if (!data) return;
    clock.dur = playlistDuration(data);
    if (clock.t > clock.dur) clock.seek(clock.dur);
  }, [data]);
  useEffect(() => {
    const w = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', w);
    return () => window.removeEventListener('beforeunload', w);
  }, [dirty]);

  const setData = (d) => { dataRef.current = d; setDataState(d); setDirty(true); };
  const begin = () => { const h = hist.current; h.past.push(dataRef.current); if (h.past.length > 100) h.past.shift(); h.future = []; bump((n) => n + 1); };
  const live = (fn) => { const d = structuredClone(dataRef.current); fn(d); setData(d); };
  const apply = (fn) => { begin(); live(fn); };
  const undo = () => { const h = hist.current; if (!h.past.length) return; h.future.push(dataRef.current); setData(h.past.pop()); };
  const redo = () => { const h = hist.current; if (!h.future.length) return; h.past.push(dataRef.current); setData(h.future.pop()); };

  const save = async () => {
    try { await api('/playlists/' + id, { method: 'PUT', body: { name, data: dataRef.current } }); setDirty(false); toast('Kaydedildi'); return true; }
    catch (e) { toastErr(e); return false; }
  };

  // --- Klip ekleme ---
  // where: { li, start } zaman çizelgesine bırakma | undefined: türüne göre kendiliğinden yerleştir
  const addClips = (clips, where, overlay) => {
    let lastId = null;
    apply((d) => {
      const total = playlistDuration(d);
      for (const c of clips) {
        let layer;
        if (where && where.li != null && d.layers[where.li]) { layer = d.layers[where.li]; c.start = round2(Math.max(0, where.start)); }
        else if (overlay) {
          c.start = round2(where && where.start != null ? where.start : clock.t);
          if (!c._keepDur) c.duration = round2(Math.max(3, total > c.start + 1 ? total - c.start : 10));
          layer = overlayLayer(d, c.start, c.start + c.duration);
        } else { layer = d.layers.find((l) => !l.locked) || newLayer(d); c.start = round2(layerEnd(layer)); }
        delete c._keepDur;
        layer.clips.push(c);
        settle(layer, c.id);
        lastId = c.id;
      }
    });
    setSel(lastId);
    const f = lastId && findClip(dataRef.current, lastId);
    if (f && !(clock.t >= f.clip.start && clock.t < f.clip.start + f.clip.duration)) clock.seek(f.clip.start);
  };
  // Kütüphaneden gelen öğe (tıklama ya da sürükle-bırak)
  const addItem = (item, where) => {
    const d = dataRef.current;
    if (item.k === 'media') {
      const m = item.m, video = m.mime.startsWith('video/');
      addClips([makeClip(video ? 'video' : 'image', { src: m.src, mediaId: m.id, fit: 'cover' }, fullRect(d), m.name, { duration: round2(video && m.duration ? m.duration : 10) })], where);
    } else if (item.k === 'web') addClips([makeClip('web', { url: item.url, zoom: 1 }, fullRect(d), item.url.replace(/^https?:\/\//, ''), { duration: 30 })], where);
    else if (item.k === 'playlist') addClips([makeClip('playlist', { playlistId: item.id }, fullRect(d), item.name, { duration: round2(item.duration || 10) })], where);
    else if (item.k === 'widget') addClips([widgetClip(item.def, d)], where, true);
    else if (item.k === 'shape') { const s = Math.min(d.width, d.height) * 0.3; addClips([makeClip('shape', { shape: item.shape, fill: '#f97316' }, { x: (d.width - s) / 2, y: (d.height - s) / 2, w: s, h: s }, 'Şekil')], where, true); }
    else if (item.k === 'template') {
      const cs = templateClips(item.tpl, d), start = where && where.start != null ? where.start : clock.t;
      let lastId;
      apply((dd) => { for (const c of cs) { c.start = round2(start); c.duration = 15; const l = overlayLayerFrom(dd, c.start, c.start + 15); l.clips.push(c); settle(l, c.id); lastId = c.id; } });
      setSel(lastId);
    } else if (item.k === 'fx' && where && where.clipId) setFx(where.clipId, item.field, item.type);
  };
  const overlayLayerFrom = (d, s, e) => { for (const l of d.layers) if (!l.locked && isFree(l, s, e)) return l; return newLayer(d); };
  const setFx = (clipId, field, type) => apply((d) => { const f = findClip(d, clipId); if (f) f.clip[field] = type === 'none' ? null : { type, dur: (f.clip[field] && f.clip[field].dur) || (field === 'transition' ? 0.8 : 0.6) }; });

  const remove = (cid = sel) => { if (!cid) return; apply((d) => { const f = findClip(d, cid); if (!f) return; f.layer.clips = f.layer.clips.filter((c) => c.id !== cid); if (d.advanced === false && f.li === 0) { let t = 0; for (const c of f.layer.clips.sort((a, b) => a.start - b.start)) { c.start = round2(t); t += c.duration; } } }); if (cid === sel) setSel(null); };
  const duplicate = (cid = sel) => {
    const f = cid && findClip(dataRef.current, cid);
    if (!f) return;
    const c = structuredClone(f.clip); c.id = uid(); c.start = f.clip.start + f.clip.duration;
    apply((d) => { const l = d.layers[f.li]; l.clips.push(c); settle(l, c.id); });
    setSel(c.id);
  };
  const split = (cid = sel, t = clock.t) => {
    const d = dataRef.current;
    let target = cid && findClip(d, cid);
    if (!target || !(t > target.clip.start && t < target.clip.start + target.clip.duration)) {
      target = null;
      for (let li = d.layers.length - 1; li >= 0 && !target; li--) { const c = d.layers[li].clips.find((x) => t > x.start && t < x.start + x.duration); if (c && !d.layers[li].locked) target = { clip: c }; }
    }
    if (target) apply((dd) => { const nid = splitClip(dd, target.clip.id, t); if (nid) setSel(nid); });
  };
  const copy = () => { const f = sel && findClip(dataRef.current, sel); if (f) { clip.current = structuredClone(f.clip); toast('Kopyalandı'); } };
  const paste = () => {
    if (!clip.current) return;
    const c = structuredClone(clip.current); c.id = uid(); c.start = round2(clock.t);
    apply((d) => { const src = findClip(d, clip.current.id); let l = src && isFree(src.layer, c.start, c.start + c.duration) ? src.layer : overlayLayerFrom(d, c.start, c.start + c.duration); l.clips.push(c); settle(l, c.id); });
    setSel(c.id);
  };

  const B = { save, id, name, data, dataRef, sel, setSel, tool, setTool, panel, setPanel, clock, media: media || [], reloadMedia, lists: (lists || []).filter((p) => p.id != id), allLists: lists || [],
    begin, live, apply, undo, redo, canUndo: hist.current.past.length > 0, canRedo: hist.current.future.length > 0, addClips, addItem, setFx, remove, duplicate, split, copy, paste, total: data ? playlistDuration(data) : 0 };
  const Bref = useRef(B);
  Bref.current = B;

  useEffect(() => {
    const k = (e) => {
      const b = Bref.current, tag = (e.target.tagName || '').toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); b.save(); return; }
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
      const key = e.key.toLowerCase();
      if (e.key === ' ') { e.preventDefault(); b.clock.toggle(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); b.remove(); }
      else if (mod && key === 'z') { e.preventDefault(); e.shiftKey ? b.redo() : b.undo(); }
      else if (mod && key === 'y') { e.preventDefault(); b.redo(); }
      else if (mod && key === 'd') { e.preventDefault(); b.duplicate(); }
      else if (mod && key === 'c') b.copy();
      else if (mod && key === 'v') b.paste();
      else if (!mod && key === 's') b.split();
      else if (!mod && key === 'v') b.setTool('select');
      else if (!mod && key === 'h') b.setTool('hand');
      else if (!mod && key === 't') b.setTool('text');
      else if (!mod && key === 'r') b.setTool('rect');
      else if (!mod && key === 'o') b.setTool('ellipse');
      else if (e.key === 'Escape') { b.setSel(null); b.setTool('select'); }
      else if (e.key.startsWith('Arrow') && b.sel) {
        e.preventDefault();
        const n = e.shiftKey ? 10 : 1, dx = e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0, dy = e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0;
        b.apply((d) => { const f = findClip(d, b.sel); if (f) { f.clip.x += dx; f.clip.y += dy; } });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') b.clock.seek(b.clock.t + (e.key === 'ArrowLeft' ? -1 : 1));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  if (!data) return null;
  return (
    <div className="bld">
      <div className="bld-top">
        <button className="btn ghost icon sm" title="Geri" onClick={() => nav('/dashboard/playlists')}><ArrowLeft size={15} /></button>
        <ListVideo size={15} />
        <input className="nm" value={name} onChange={(e) => { setName(e.target.value); setDirty(true); }} />
        <div className="grow" />
        <button className="btn ghost icon sm hide-m" title="Kısayollar" onClick={() => setHelp(true)}><CircleHelp size={15} /></button>
        <button className="btn" onClick={async () => { if (!dirty || (await save())) setSend(true); }}><MonitorUp size={14} /><span className="hide-m">Ekrana Gönder</span></button>
        <button className="btn primary" onClick={save}><Save size={14} />Kaydet{dirty ? ' •' : ''}</button>
      </div>
      <div className="bld-mid" style={{ position: 'relative' }}>
        <div className="bld-tools">
          {TOOLS.map((t, i) => t ? (() => { const [kind, key, title, Icon] = t; const on = kind === 'tool' ? tool === key : panel === key;
            return <button key={key} title={title} className={on ? 'on' : ''} onClick={() => (kind === 'tool' ? setTool(key) : setPanel(panel === key ? null : key))}><Icon size={15} /></button>; })() : <hr key={i} />)}
        </div>
        {panel && <Library B={B} />}
        <StageView B={B} onFull={() => { clock.pause(); setFull(true); }} />
        <Props B={B} />
      </div>
      <Timeline B={B} />
      {send && <SendModal playlistId={Number(id)} name={name} onClose={() => setSend(false)} />}
      {full && (
        <div className="overlay" style={{ background: '#000', padding: 0 }} onClick={() => setFull(false)}>
          <Preview data={data} lists={lists} style={{ width: '100vw', height: '100vh', borderRadius: 0, background: '#000' }} />
          <button className="btn icon" style={{ position: 'fixed', right: 14, top: 14 }}><X size={15} /></button>
        </div>
      )}
      {help && (
        <Modal title="Klavye Kısayolları" onClose={() => setHelp(false)}>
          {[['Boşluk', 'Oynat / durdur'], ['Del', 'Seçili klibi sil'], ['S', 'Oynatma çizgisinde böl'], ['Ctrl+D', 'Çoğalt'], ['Ctrl+C / Ctrl+V', 'Kopyala / yapıştır'], ['Ctrl+Z / Ctrl+Y', 'Geri al / yinele'], ['Ok tuşları', 'Seçili öğeyi 1 px kaydır (Shift: 10 px)'], ['V H T R O', 'Seç, kaydır, yazı, dikdörtgen, elips'], ['Ctrl+tekerlek', 'Sahneyi yakınlaştır'], ['Ctrl+S', 'Kaydet']].map(([k, v]) => <div className="kv" key={k} style={{ padding: '7px 0' }}><span>{v}</span><b className="mono">{k}</b></div>)}
        </Modal>
      )}
    </div>
  );
}
