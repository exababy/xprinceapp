import React, { useEffect, useRef, useState } from 'react';
import { MousePointer2, Scissors, Copy, Trash2, Magnet, Undo2, Redo2, Minus, Plus, Maximize2, Play, Pause, Eye, EyeOff, Lock, Unlock, Film, Image as ImageIcon, Globe, ListVideo, Type, Square, LayoutDashboard, ArrowLeftRight, X } from 'lucide-react';
import { Switch } from '../ui.jsx';
import { findClip, settle, newLayer, round2 } from './ops.js';
import { useClockT, useClockPlaying } from './hooks.js';

const ICON = { video: Film, image: ImageIcon, web: Globe, playlist: ListVideo, text: Type, shape: Square, widget: LayoutDashboard };
const ROW = 26, STEPS = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
const fmtT = (s) => (s % 1 ? s.toFixed(1) + 's' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
const fmtD = (d) => (d >= 10 ? Math.round(d) : round2(d)) + 's';

function Playhead({ clock, pps }) {
  const t = useClockT(clock);
  return <div className="playhead" style={{ left: t * pps }} />;
}
function TimeLabel({ clock, total }) {
  const t = useClockT(clock);
  return <span className="time">{t.toFixed(1)}s / {total.toFixed(1)}s</span>;
}
function PlayBtn({ clock }) {
  const p = useClockPlaying(clock);
  return <button className="btn ghost icon sm" title="Oynat / Durdur (Boşluk)" onClick={() => clock.toggle()}>{p ? <Pause size={13} /> : <Play size={13} />}</button>;
}

export default function Timeline({ B }) {
  const { data, clock, sel, total } = B;
  const [pps, setPps] = useState(8);
  const [tlTool, setTlTool] = useState('select');
  const [snap, setSnap] = useState(true);
  const [over, setOver] = useState(null);
  const [height, setHeight] = useState(Number(localStorage.getItem('xp.tlh')) || 150);
  const scroll = useRef(), left = useRef(), fitted = useRef(false);
  const adv = data.advanced !== false;
  const rows = data.layers.map((l, li) => ({ l, li })).reverse(); // üstteki katman en üstte

  const fit = () => { const w = scroll.current ? scroll.current.clientWidth : 800; setPps(Math.max(1, Math.min(200, (w - 60) / Math.max(10, total)))); };
  // Kullanıcı elle yakınlaştırmadıkça süre değiştikçe tüm liste görünür kalır
  useEffect(() => { if (!fitted.current && total > 0 && scroll.current) fit(); }, [total, adv]);
  const zoomTo = (v) => { fitted.current = true; setPps(v); };
  const width = Math.max((total + 20) * pps, scroll.current ? scroll.current.clientWidth : 0);
  const step = STEPS.find((s) => s * pps >= 54) || 600;
  const ticks = [];
  for (let s = 0; s * pps < width; s += step) ticks.push(s);

  const timeAt = (clientX) => { const r = scroll.current.getBoundingClientRect(); return Math.max(0, (clientX - r.left + scroll.current.scrollLeft) / pps); };
  const rowAt = (clientY) => { const r = scroll.current.getBoundingClientRect(); const i = Math.floor((clientY - r.top + scroll.current.scrollTop - 20) / ROW); return rows[Math.max(0, Math.min(rows.length - 1, i))].li; };
  const drag = (onMove, onUp) => {
    const up = (ev) => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', up); onUp && onUp(ev); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', up);
  };
  // Klip kenarlarına, oynatma çizgisine ve sıfıra yapışma
  const snapTo = (v, skipId, extra = []) => {
    if (!snap) return v;
    let best = v, bd = 7 / pps;
    const pts = [0, clock.t, ...extra];
    for (const l of B.dataRef.current.layers) for (const c of l.clips) if (c.id !== skipId) pts.push(c.start, c.start + c.duration);
    for (const p of pts) if (Math.abs(p - v) < bd) { bd = Math.abs(p - v); best = p; }
    return best;
  };

  const seekDrag = (e) => { clock.pause(); clock.seek(timeAt(e.clientX)); drag((ev) => clock.seek(timeAt(ev.clientX))); };

  const clipDown = (e, c, li) => {
    e.stopPropagation();
    if (data.layers[li].locked) return;
    if (tlTool === 'cut') { B.split(c.id, timeAt(e.clientX)); return; }
    B.setSel(c.id);
    const x0 = e.clientX, o = c.start;
    let started = false;
    drag((ev) => {
      if (!started) { if (Math.abs(ev.clientX - x0) < 3) return; started = true; B.begin(); }
      let ns = Math.max(0, o + (ev.clientX - x0) / pps);
      const s1 = snapTo(ns, c.id), s2 = snapTo(ns + c.duration, c.id) - c.duration;
      ns = Math.abs(s1 - ns) <= Math.abs(s2 - ns) ? s1 : s2;
      const tli = adv ? rowAt(ev.clientY) : li;
      B.live((d) => {
        const f = findClip(d, c.id);
        f.clip.start = Math.max(0, ns);
        if (tli !== f.li && !d.layers[tli].locked) { f.layer.clips = f.layer.clips.filter((x) => x.id !== c.id); d.layers[tli].clips.push(f.clip); }
      });
    }, () => { if (started) B.live((d) => { const f = findClip(d, c.id); settle(f.layer, c.id); }); });
  };
  const edgeDown = (e, c, side) => {
    e.stopPropagation();
    B.setSel(c.id);
    const x0 = e.clientX, o = { s: c.start, d: c.duration, trim: (c.props && c.props.trimStart) || 0 };
    B.begin();
    drag((ev) => {
      const dt = (ev.clientX - x0) / pps;
      B.live((d) => {
        const f = findClip(d, c.id), k = f.clip;
        const others = f.layer.clips.filter((x) => x.id !== c.id);
        if (side === 'r') {
          let end = snapTo(o.s + o.d + dt, c.id);
          const next = Math.min(...others.filter((x) => x.start >= o.s + o.d - 1e-6).map((x) => x.start), Infinity);
          k.duration = round2(Math.max(0.5, Math.min(end, next) - o.s));
        } else {
          let st = Math.max(0, snapTo(o.s + dt, c.id));
          const prev = Math.max(...others.filter((x) => x.start + x.duration <= o.s + 1e-6).map((x) => x.start + x.duration), 0);
          st = Math.min(Math.max(st, prev), o.s + o.d - 0.5);
          if (k.type === 'video') { st = Math.max(st, o.s - o.trim); k.props.trimStart = round2(o.trim + (st - o.s)); }
          k.start = round2(st); k.duration = round2(o.s + o.d - st);
        }
      });
    });
  };

  const onDrop = (e, li) => {
    e.preventDefault(); setOver(null);
    try { const it = JSON.parse(e.dataTransfer.getData('application/x-xp')); if (it.k !== 'fx') B.addItem(it, { li, start: snapTo(timeAt(e.clientX)) }); } catch {}
  };
  const layerOp = (li, fn) => B.apply((d) => fn(d.layers[li], d));
  const resize = (e) => {
    const y0 = e.clientY, h0 = height;
    drag((ev) => setHeight(Math.max(110, Math.min(window.innerHeight * 0.6, h0 + y0 - ev.clientY))), () => localStorage.setItem('xp.tlh', String(height)));
  };

  // Basit mod: ilk katmandaki klipler sıralı kartlar halinde
  const base = data.layers[0];
  const reorder = (from, to) => B.apply((d) => { const cs = d.layers[0].clips.sort((a, b) => a.start - b.start); const [m] = cs.splice(from, 1); cs.splice(to, 0, m); let t = 0; for (const c of cs) { c.start = round2(t); t += c.duration; } });
  const thumb = (c) => { const m = B.media.find((x) => x.src === (c.props && c.props.src)); return m && m.thumbSrc; };

  return (
    <div className="tl" style={{ height }}>
      <div className="tl-resize" onPointerDown={resize} />
      <div className="tl-h">
        <span className="ttl">ZAMAN ÇİZELGESİ</span>
        {adv && <>
          <button className={'btn ghost icon sm' + (tlTool === 'select' ? ' on' : '')} title="Seç" onClick={() => setTlTool('select')}><MousePointer2 size={13} /></button>
          <button className={'btn ghost icon sm' + (tlTool === 'cut' ? ' on' : '')} title="Böl: bir klibe tıklayın (S: oynatma çizgisinde böl)" onClick={() => setTlTool(tlTool === 'cut' ? 'select' : 'cut')}><Scissors size={13} /></button>
          <span style={{ width: 1, height: 14, background: 'var(--line)', margin: '0 3px' }} />
        </>}
        <button className="btn ghost icon sm" title="Çoğalt (Ctrl+D)" disabled={!sel} onClick={() => B.duplicate()}><Copy size={13} /></button>
        <button className="btn ghost icon sm" title="Sil (Del)" disabled={!sel} onClick={() => B.remove()}><Trash2 size={13} /></button>
        {adv && <button className={'btn ghost icon sm' + (snap ? ' on' : '')} title="Yapışma" onClick={() => setSnap(!snap)}><Magnet size={13} /></button>}
        <TimeLabel clock={clock} total={total} />
        <div className="grow" />
        <button className="btn ghost icon sm" title="Geri al" disabled={!B.canUndo} onClick={B.undo}><Undo2 size={13} /></button>
        <button className="btn ghost icon sm" title="Yinele" disabled={!B.canRedo} onClick={B.redo}><Redo2 size={13} /></button>
        {adv && <>
          <button className="btn ghost icon sm" title="Uzaklaştır" onClick={() => zoomTo(Math.max(0.5, pps / 1.4))}><Minus size={13} /></button>
          <button className="btn ghost icon sm" title="Sığdır" onClick={() => { fitted.current = false; fit(); }}><Maximize2 size={12} /></button>
          <button className="btn ghost icon sm" title="Yakınlaştır" onClick={() => zoomTo(Math.min(300, pps * 1.4))}><Plus size={13} /></button>
        </>}
        <PlayBtn clock={clock} />
        <Switch on={adv} onChange={(v) => B.apply((d) => { d.advanced = v; })} />
        <span className="muted xs hide-m">Gelişmiş Zaman Çizelgesi</span>
      </div>
      {adv ? (
        <div className="tl-body">
          <div className="tl-left" ref={left}>
            <div className="ruler-sp" />
            {rows.map(({ l, li }) => (
              <div className="tl-lrow" key={l.id}>
                <span className="n">{li + 1}</span>
                <input value={l.name} onChange={(e) => B.live((d) => { d.layers[li].name = e.target.value; })} />
                <button className={l.visible === false ? 'off' : ''} title="Göster / gizle" onClick={() => layerOp(li, (x) => { x.visible = x.visible === false; })}>{l.visible === false ? <EyeOff size={11} /> : <Eye size={11} />}</button>
                <button className={l.locked ? '' : 'off'} title="Kilitle" onClick={() => layerOp(li, (x) => { x.locked = !x.locked; })}>{l.locked ? <Lock size={11} /> : <Unlock size={11} />}</button>
                {data.layers.length > 1 && !l.clips.length && <button title="Katmanı sil" onClick={() => B.apply((d) => { d.layers.splice(li, 1); })}><X size={11} /></button>}
              </div>
            ))}
            <button className="tl-add" onClick={() => B.apply((d) => { newLayer(d); })}><Plus size={11} />Katman Ekle</button>
          </div>
          <div className="tl-scroll" ref={scroll} onScroll={(e) => { left.current.scrollTop = e.currentTarget.scrollTop; }} onPointerDown={(e) => { if (e.target === e.currentTarget || e.target.classList.contains('tl-row')) { B.setSel(null); seekDrag(e); } }}>
            <div style={{ width, position: 'relative', minHeight: '100%' }}>
              <div className="tl-ruler" onPointerDown={(e) => { e.stopPropagation(); seekDrag(e); }}>{ticks.map((s) => <i key={s} style={{ left: s * pps }}>{fmtT(s)}</i>)}</div>
              {rows.map(({ l, li }) => (
                <div key={l.id} className={'tl-row' + (over === li ? ' over' : '')} style={{ opacity: l.visible === false ? 0.45 : 1 }}
                  onDragOver={(e) => { e.preventDefault(); setOver(li); }} onDragLeave={() => setOver(null)} onDrop={(e) => onDrop(e, li)}>
                  {l.clips.map((c) => {
                    const Icon = ICON[c.type] || Square, w = Math.max(6, c.duration * pps - 1);
                    return (
                      <div key={c.id} className={`clip t-${c.type}` + (sel === c.id ? ' sel-on' : '')} style={{ left: c.start * pps, width: w, cursor: tlTool === 'cut' ? 'col-resize' : l.locked ? 'not-allowed' : 'grab', paddingLeft: c.transition ? 18 : 6 }}
                        title={`${c.name} • ${fmtD(c.duration)}`} onPointerDown={(e) => clipDown(e, c, li)}
                        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); try { const it = JSON.parse(e.dataTransfer.getData('application/x-xp')); if (it.k === 'fx') { B.setFx(c.id, it.field, it.type); B.setSel(c.id); } else onDrop(e, li); } catch {} }}>
                        {c.transition && <span className="tr" title="Geçiş"><ArrowLeftRight size={9} /></span>}
                        {w > 34 && <Icon size={11} style={{ flex: 'none' }} />}
                        {w > 60 && <span className="trunc">{c.name}</span>}
                        {w > 90 && <span className="d">{fmtD(c.duration)}</span>}
                        {tlTool !== 'cut' && !l.locked && <><span className="h l" onPointerDown={(e) => edgeDown(e, c, 'l')} /><span className="h r" onPointerDown={(e) => edgeDown(e, c, 'r')} /></>}
                      </div>
                    );
                  })}
                </div>
              ))}
              <Playhead clock={clock} pps={pps} />
            </div>
          </div>
        </div>
      ) : (
        <div className="strip" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); try { const it = JSON.parse(e.dataTransfer.getData('application/x-xp')); if (it.k === 'media' || it.k === 'web' || it.k === 'playlist') B.addItem(it); } catch {} }}>
          {!base.clips.length && <div className="empty grow" style={{ padding: 14 }}>Kütüphaneden görsel, video veya web sayfası ekleyin; kartları sürükleyerek sıralayın.</div>}
          {[...base.clips].sort((a, b) => a.start - b.start).map((c, i) => {
            const Icon = ICON[c.type] || Square, th = thumb(c);
            return (
              <div key={c.id} className={'strip-card' + (sel === c.id ? ' sel-on' : '')} draggable onDragStart={(e) => e.dataTransfer.setData('text/x-strip', String(i))}
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const from = e.dataTransfer.getData('text/x-strip'); if (from !== '') { e.preventDefault(); e.stopPropagation(); reorder(Number(from), i); } }}
                onClick={() => { B.setSel(c.id); clock.seek(c.start); }}>
                <div className="im">{th ? <img src={th} alt="" draggable={false} /> : <Icon size={18} />}</div>
                <div className="bt"><div className="trunc" style={{ fontWeight: 600 }}>{i + 1}. {c.name}</div>
                  <div className="row" style={{ gap: 3, marginTop: 3 }}>
                    <input className="input" style={{ height: 22, fontSize: 11, padding: '0 4px' }} type="number" min="1" step="1" value={c.duration} disabled={c.type === 'video'} title={c.type === 'video' ? 'Video süresi kendiliğinden algılanır' : 'Süre (sn)'}
                      onClick={(e) => e.stopPropagation()} onChange={(e) => B.apply((d) => { const f = findClip(d, c.id); f.clip.duration = Math.max(1, Number(e.target.value) || 1); const cs = d.layers[0].clips.sort((a, b) => a.start - b.start); let t = 0; for (const x of cs) { x.start = round2(t); t += x.duration; } })} />
                    <span className="muted xs">sn</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
