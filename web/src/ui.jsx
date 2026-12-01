import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { X, MoreVertical } from 'lucide-react';

/* ---- Modal ---- */
export function Modal({ title, onClose, children, footer, width }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose && onClose()}>
      <div className="modal" style={width ? { maxWidth: width } : null}>
        {title != null && <div className="modal-h"><span>{title}</span><button className="btn ghost icon sm" onClick={onClose}><X size={15} /></button></div>}
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>, document.body);
}

/* ---- Açılır menü ---- */
export function Menu({ items, children, icon }) {
  const [pos, setPos] = useState(null);
  const ref = useRef();
  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    window.addEventListener('mousedown', close);
    window.addEventListener('scroll', close, true);
    return () => { window.removeEventListener('mousedown', close); window.removeEventListener('scroll', close, true); };
  }, [pos]);
  const open = (e) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) });
  };
  useLayoutEffect(() => {
    if (pos && ref.current) { const r = ref.current.getBoundingClientRect(); if (r.bottom > window.innerHeight - 8) ref.current.style.top = Math.max(8, pos.top - r.height - 40) + 'px'; }
  }, [pos]);
  return (
    <>
      {children ? React.cloneElement(children, { onClick: open }) : <button className="btn icon" onClick={open}>{icon || <MoreVertical size={14} />}</button>}
      {pos && createPortal(
        <div className="menu" ref={ref} style={pos} onMouseDown={(e) => e.stopPropagation()}>
          {items.filter(Boolean).map((it, i) => it === '-' ? <hr key={i} /> : (
            <button key={i} className={it.danger ? 'danger' : ''} onClick={() => { setPos(null); it.onClick(); }}>{it.icon}{it.label}</button>
          ))}
        </div>, document.body)}
    </>
  );
}

/* ---- Bildirim + onay + ad sorma (her yerden çağrılabilir) ---- */
let state = { toasts: [], dialog: null }, subs = new Set(), tid = 0;
const set = (p) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export function toast(msg, bad) {
  const id = ++tid;
  set({ toasts: [...state.toasts, { id, msg, bad }] });
  setTimeout(() => set({ toasts: state.toasts.filter((t) => t.id !== id) }), bad ? 6000 : 2800);
}
export const toastErr = (e) => toast(e.message || String(e), true);
export const confirmDialog = (opts) => new Promise((res) => set({ dialog: { kind: 'confirm', ...opts, res } }));
export const promptDialog = (opts) => new Promise((res) => set({ dialog: { kind: 'prompt', ...opts, res } }));

export function DialogHost() {
  const s = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);
  const d = s.dialog;
  const [val, setVal] = useState('');
  useEffect(() => { if (d && d.kind === 'prompt') setVal(d.value || ''); }, [d]);
  const close = (v) => { d.res(v); set({ dialog: null }); };
  return (
    <>
      {d && (
        <Modal title={d.title} onClose={() => close(d.kind === 'prompt' ? null : false)}
          footer={<><button className="btn" onClick={() => close(d.kind === 'prompt' ? null : false)}>Vazgeç</button>
            <button className={'btn primary'} style={d.danger ? { background: 'var(--danger)', borderColor: 'var(--danger)', color: '#fff' } : null} onClick={() => close(d.kind === 'prompt' ? val.trim() || null : true)}>{d.ok || 'Tamam'}</button></>}>
          {d.text && <p className="muted" style={{ margin: '0 0 10px' }}>{d.text}</p>}
          {d.kind === 'prompt' && <input className="input" autoFocus value={val} placeholder={d.placeholder} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && close(val.trim() || null)} />}
        </Modal>
      )}
      <div className="toasts">{s.toasts.map((t) => <div key={t.id} className={'toast' + (t.bad ? ' bad' : '')}>{t.msg}</div>)}</div>
    </>
  );
}

/* ---- Küçük parçalar ---- */
export const Seg = ({ value, onChange, options, full }) => (
  <div className={'seg' + (full ? ' full' : '')}>
    {options.map((o) => <button key={o.value} type="button" className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.icon}{o.label}</button>)}
  </div>
);
export const Switch = ({ on, onChange }) => <button type="button" className={'switch' + (on ? ' on' : '')} onClick={() => onChange(!on)} />;

export function TagInput({ value, onChange, suggestions = [] }) {
  const [t, setT] = useState('');
  const add = (v) => { v = v.trim(); if (v && !value.includes(v)) onChange([...value, v]); setT(''); };
  return (
    <div>
      <div className="chips">
        {value.map((v) => <span className="chip" key={v}>{v}<button type="button" onClick={() => onChange(value.filter((x) => x !== v))}><X size={11} /></button></span>)}
        <input value={t} placeholder={value.length ? '' : 'Etiket ekle…'} onChange={(e) => setT(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(t); } else if (e.key === 'Backspace' && !t && value.length) onChange(value.slice(0, -1)); }} onBlur={() => add(t)} />
      </div>
      {suggestions.filter((s) => !value.includes(s)).length > 0 && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 4, marginTop: 5 }}>
          {suggestions.filter((s) => !value.includes(s)).map((s) => <button type="button" key={s} className="chip" style={{ cursor: 'pointer' }} onClick={() => add(s)}>+ {s}</button>)}
        </div>
      )}
    </div>
  );
}

// Veri çekme: yükle + isteğe bağlı aralıklı yenileme
export function useLoad(fn, deps = [], every = 0) {
  const [data, setData] = useState(null);
  const f = useRef(fn);
  f.current = fn;
  const reload = React.useCallback(() => f.current().then(setData).catch(() => {}), []);
  useEffect(() => {
    reload();
    if (!every) return;
    const i = setInterval(reload, every);
    return () => clearInterval(i);
  }, deps); // eslint-disable-line
  return [data, reload, setData];
}

export function Sparkline({ values, color = '#f97316', height = 46 }) {
  const v = values.filter((x) => x != null);
  if (v.length < 2) return <div style={{ height }} />;
  const min = Math.min(...v), max = Math.max(...v), span = max - min || 1, W = 300;
  const pts = v.map((x, i) => [(i / (v.length - 1)) * W, height - 4 - ((x - min) / span) * (height - 10)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" style={{ width: '100%', height, display: 'block' }}>
      <path d={`${line} L${W} ${height} L0 ${height} Z`} fill={color} opacity=".14" />
      <path d={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
