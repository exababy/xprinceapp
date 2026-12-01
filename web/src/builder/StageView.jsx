import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Minus, Plus, Maximize2, MonitorPlay } from 'lucide-react';
import { Stage } from '../../../shared/render.js';
import { widgetFetch } from '../Preview.jsx';
import { makeClip } from './catalog.js';
import { findClip } from './ops.js';
import { useClockT } from './hooks.js';

const HANDLES = [['nw', 0, 0], ['n', 50, 0], ['ne', 100, 0], ['e', 100, 50], ['se', 100, 100], ['s', 50, 100], ['sw', 0, 100], ['w', 0, 50]];
const CURSOR = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize' };

export default function StageView({ B, onFull }) {
  const { data, clock, sel, tool } = B;
  const wrap = useRef(), root = useRef(), stage = useRef();
  const [box, setBox] = useState({ w: 800, h: 500 });
  const [zoom, setZoom] = useState(null); // null: sığdır
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [guides, setGuides] = useState([]);
  const [draw, setDraw] = useState(null);
  const t = useClockT(clock);
  const Bref = useRef(B);
  Bref.current = B;

  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => { const r = wrap.current.getBoundingClientRect(); setBox({ w: r.width, h: r.height }); });
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  const fit = Math.max(0.02, Math.min((box.w - 60) / data.width, (box.h - 50) / data.height));
  const z = zoom || fit;
  const left = (box.w - data.width * z) / 2 + pan.x, top = (box.h - data.height * z) / 2 + pan.y;

  // Sahne motoru: her karede güncel veriyi ve saat konumunu çizer
  useEffect(() => {
    const st = new Stage(root.current, { editor: true, muted: false, fetchJson: widgetFetch, getPlaylist: (id) => Bref.current.allLists.find((p) => p.id == id) });
    stage.current = st;
    let raf, last = null;
    const loop = () => {
      const b = Bref.current;
      if (b.data !== last) { st.setData(b.data); last = b.data; }
      st.update(b.clock.t, b.clock.playing);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); st.destroy(); };
  }, []);

  const toStage = (e) => { const r = root.current.getBoundingClientRect(); return { x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z }; };
  const hit = (p) => {
    for (let li = data.layers.length - 1; li >= 0; li--) {
      const l = data.layers[li];
      if (l.visible === false || l.locked) continue;
      for (const c of l.clips) if (clock.t >= c.start && clock.t < c.start + c.duration && p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) return c;
    }
    return null;
  };
  const drag = (e, onMove, onUp) => {
    const move = (ev) => onMove(ev);
    const up = (ev) => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); onUp && onUp(ev); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const onDown = (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    const p0 = toStage(e);
    if (tool === 'hand' || e.button === 1) {
      const s = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
      drag(e, (ev) => setPan({ x: s.px + ev.clientX - s.x, y: s.py + ev.clientY - s.y }));
      return;
    }
    if (tool === 'text' || tool === 'rect' || tool === 'ellipse') {
      drag(e, (ev) => { const p = toStage(ev); setDraw({ x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }); }, (ev) => {
        const p = toStage(ev);
        let r = { x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) };
        const m = Math.min(data.width, data.height);
        if (r.w < 12 || r.h < 12) r = tool === 'text' ? { x: p0.x - m * 0.3, y: p0.y - m * 0.07, w: m * 0.6, h: m * 0.14 } : { x: p0.x - m * 0.12, y: p0.y - m * 0.12, w: m * 0.24, h: m * 0.24 };
        const c = tool === 'text'
          ? makeClip('text', { text: 'Yazınızı girin', size: Math.round(Math.max(24, Math.min(r.h * 0.6, m * 0.08))), color: '#ffffff', weight: 700, align: 'center', valign: 'middle', padding: 0, shadow: true }, r, 'Yazı')
          : makeClip('shape', { shape: tool, fill: '#f97316' }, r, tool === 'rect' ? 'Dikdörtgen' : 'Elips');
        setDraw(null);
        B.addClips([c], null, true);
        B.setTool('select');
      });
      return;
    }
    const c = hit(p0);
    B.setSel(c ? c.id : null);
    if (!c) return;
    let started = false;
    const o = { x: c.x, y: c.y };
    drag(e, (ev) => {
      const p = toStage(ev);
      let nx = o.x + p.x - p0.x, ny = o.y + p.y - p0.y;
      if (!started) { if (Math.abs(p.x - p0.x) + Math.abs(p.y - p0.y) < 3 / z) return; started = true; B.begin(); }
      // Sahne kenarlarına ve ortasına yapışma
      const g = [], tol = 7 / z, W = data.width, H = data.height;
      for (const [a, b] of [[0, 0], [W / 2, c.w / 2], [W, c.w]]) if (Math.abs(nx + b - a) < tol) { nx = a - b; g.push({ v: a }); }
      for (const [a, b] of [[0, 0], [H / 2, c.h / 2], [H, c.h]]) if (Math.abs(ny + b - a) < tol) { ny = a - b; g.push({ h: a }); }
      setGuides(ev.altKey ? [] : g);
      B.live((d) => { const f = findClip(d, c.id); f.clip.x = Math.round(nx); f.clip.y = Math.round(ny); });
    }, () => setGuides([]));
  };

  const onHandle = (e, dir, c) => {
    e.stopPropagation();
    const p0 = toStage(e), o = { x: c.x, y: c.y, w: c.w, h: c.h }, ar = c.w / c.h;
    B.begin();
    drag(e, (ev) => {
      const p = toStage(ev), dx = p.x - p0.x, dy = p.y - p0.y;
      let { x, y, w, h } = o;
      if (dir.includes('e')) w = o.w + dx;
      if (dir.includes('w')) { w = o.w - dx; x = o.x + dx; }
      if (dir.includes('s')) h = o.h + dy;
      if (dir.includes('n')) { h = o.h - dy; y = o.y + dy; }
      if (ev.shiftKey && dir.length === 2) { h = w / ar; if (dir.includes('n')) y = o.y + o.h - h; }
      if (w < 10) { w = 10; if (dir.includes('w')) x = o.x + o.w - 10; }
      if (h < 10) { h = 10; if (dir.includes('n')) y = o.y + o.h - 10; }
      B.live((d) => { const f = findClip(d, c.id); Object.assign(f.clip, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }); });
    });
  };

  const onWheel = (e) => {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(Math.max(0.03, Math.min(4, z * (e.deltaY < 0 ? 1.1 : 0.9)))); }
    else setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
  };
  useEffect(() => {
    const el = wrap.current, f = (e) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); };
    el.addEventListener('wheel', f, { passive: false });
    return () => el.removeEventListener('wheel', f);
  }, []);

  const f = sel && findClip(data, sel);
  const sc = f && t >= f.clip.start && t < f.clip.start + f.clip.duration && f.layer.visible !== false ? f.clip : null;
  const cursor = tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair';
  return (
    <div className="bld-stage" ref={wrap} onWheel={onWheel} onPointerDown={(e) => { if (e.target === wrap.current) { if (tool === 'hand') onDown(e); else B.setSel(null); } }}
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); try { const it = JSON.parse(e.dataTransfer.getData('application/x-xp')); if (it.k !== 'fx') B.addItem(it); else if (sel) B.setFx(sel, it.field, it.type); } catch {} }}>
      <div className="canvas" style={{ left, top, width: data.width * z, height: data.height * z, cursor }} onPointerDown={onDown}>
        <div ref={root} style={{ transform: `scale(${z})`, pointerEvents: 'none' }} />
        {sc && (
          <div className="sel" style={{ left: sc.x * z, top: sc.y * z, width: sc.w * z, height: sc.h * z, transform: `rotate(${sc.rotation || 0}deg)` }}>
            {!f.layer.locked && tool === 'select' && HANDLES.map(([d, x, y]) => <b key={d} style={{ left: x + '%', top: y + '%', cursor: CURSOR[d] }} onPointerDown={(e) => onHandle(e, d, sc)} />)}
          </div>
        )}
        {guides.map((g, i) => g.v != null ? <div key={i} className="guide" style={{ left: g.v * z, top: 0, bottom: 0, width: 1 }} /> : <div key={i} className="guide" style={{ top: g.h * z, left: 0, right: 0, height: 1 }} />)}
        {draw && <div className="sel" style={{ left: draw.x * z, top: draw.y * z, width: draw.w * z, height: draw.h * z, borderStyle: 'dashed' }} />}
      </div>
      <div className="topr"><button className="btn icon sm" title="Tam ekran önizleme" onClick={onFull}><MonitorPlay size={13} /></button></div>
      <div className="zoom">
        <button className="btn ghost icon sm" onClick={() => setZoom(Math.max(0.03, z / 1.2))}><Minus size={13} /></button>
        <span>{Math.round(z * 100)}%</span>
        <button className="btn ghost icon sm" onClick={() => setZoom(Math.min(4, z * 1.2))}><Plus size={13} /></button>
        <button className="btn ghost icon sm" title="Sığdır" onClick={() => { setZoom(null); setPan({ x: 0, y: 0 }); }}><Maximize2 size={12} /></button>
      </div>
    </div>
  );
}
