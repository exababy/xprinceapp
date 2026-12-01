import React, { useEffect, useState } from 'react';
import { RectangleHorizontal, RectangleVertical, ChevronDown, Maximize, AlignStartVertical, AlignCenterVertical, AlignEndVertical, AlignStartHorizontal, AlignCenterHorizontal, AlignEndHorizontal, PanelRight, X, ArrowUp, ArrowDown } from 'lucide-react';
import { Seg } from '../ui.jsx';
import { SIZES, TYPE_LABEL, widgetDef, SHAPES, EMOJIS, FONTS, ANIM_IN, ANIM_OUT, TRANSITIONS } from './catalog.js';
import { findClip, settle, round2, isFree, newLayer } from './ops.js';

// Yazarken her tuşta veri güncellenir; geri alma adımı odak başına bir kez eklenir
function Num({ label, value, onChange, onStart, step = 1, min, max, suffix }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return (
    <div className="num"><span>{label}</span>
      <input type="number" step={step} min={min} max={max} value={v} onFocus={onStart}
        onChange={(e) => { setV(e.target.value); const n = Number(e.target.value); if (e.target.value !== '' && !isNaN(n)) onChange(Math.max(min ?? -1e6, Math.min(max ?? 1e6, n))); }} onBlur={() => setV(String(value))} />
      {suffix && <span>{suffix}</span>}</div>
  );
}
const Sec = ({ title, children, defOpen = true }) => {
  const [open, setOpen] = useState(defOpen);
  return <div className="p-sec"><h4 onClick={() => setOpen(!open)}><ChevronDown size={11} style={{ transform: open ? '' : 'rotate(-90deg)' }} />{title}</h4>{open && children}</div>;
};
const Row = ({ label, children }) => <div className="p-row"><label>{label}</label>{children}</div>;
function Color({ value, onChange, onStart, clearable }) {
  const hex = /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#000000';
  return <>
    <input type="color" value={hex} onFocus={onStart} onClick={onStart} onChange={(e) => onChange(e.target.value)} />
    <input className="input" value={value || ''} placeholder={clearable ? 'Yok' : ''} onFocus={onStart} onChange={(e) => onChange(e.target.value)} />
    {clearable && value && <button className="btn ghost icon sm" title="Kaldır" onClick={() => { onStart(); onChange(''); }}><X size={11} /></button>}
  </>;
}

export default function Props({ B }) {
  const { data, sel } = B;
  const [w, setW] = useState(data.width), [h, setH] = useState(data.height);
  const [hidden, setHidden] = useState(false);
  useEffect(() => { setW(data.width); setH(data.height); }, [data.width, data.height]);
  const portrait = data.height > data.width;
  const f = sel && findClip(data, sel);
  const c = f && f.clip;

  // Boyut değişince klipler orantılı ölçeklenir (tam ekran öğeler tam ekran kalır)
  const resize = (nw, nh) => {
    nw = Math.max(100, Math.min(8000, Math.round(nw))); nh = Math.max(100, Math.min(8000, Math.round(nh)));
    if (nw === data.width && nh === data.height) return;
    B.apply((d) => {
      const kx = nw / d.width, ky = nh / d.height, k = Math.min(kx, ky);
      for (const l of d.layers) for (const cl of l.clips) {
        cl.x = Math.round(cl.x * kx); cl.w = Math.round(cl.w * kx); cl.y = Math.round(cl.y * ky); cl.h = Math.round(cl.h * ky);
        if (cl.type === 'text') { cl.props.size = Math.round((cl.props.size || 80) * k); cl.props.padding = Math.round((cl.props.padding || 0) * k); }
        cl.radius = Math.round((cl.radius || 0) * k);
      }
      d.width = nw; d.height = nh;
    });
  };
  const preset = SIZES.find((s) => (portrait ? s.h === data.width && s.w === data.height : s.w === data.width && s.h === data.height));
  const up = (fn) => B.live((d) => { const x = findClip(d, sel); if (x) fn(x.clip, x.layer, d); });
  const one = (fn) => B.apply((d) => { const x = findClip(d, sel); if (x) fn(x.clip, x.layer, d); });
  const P = (k) => (v) => up((cl) => { cl.props[k] = v; });
  const align = (ax, pos) => one((cl) => { if (ax === 'x') cl.x = Math.round(pos === 0 ? 0 : pos === 1 ? (data.width - cl.w) / 2 : data.width - cl.w); else cl.y = Math.round(pos === 0 ? 0 : pos === 1 ? (data.height - cl.h) / 2 : data.height - cl.h); });
  const moveLayer = (dir) => B.apply((d) => {
    const x = findClip(d, sel); if (!x) return;
    let ti = x.li + dir;
    if (ti < 0) return;
    if (ti >= d.layers.length) newLayer(d);
    while (d.layers[ti] && !isFree(d.layers[ti], x.clip.start, x.clip.start + x.clip.duration)) { ti += dir; if (ti < 0) return; if (ti >= d.layers.length) newLayer(d); }
    x.layer.clips = x.layer.clips.filter((k) => k.id !== sel); d.layers[ti].clips.push(x.clip); settle(d.layers[ti], sel);
  });

  const field = (fd) => {
    const p = c.props, v = p[fd.key];
    const hint = fd.hint && <div className="p-hint">{fd.hint}</div>;
    if (fd.type === 'check') return <Row key={fd.key} label={fd.label}><input type="checkbox" checked={!!v} onChange={(e) => one((cl) => { cl.props[fd.key] = e.target.checked; })} /></Row>;
    if (fd.type === 'color') return <Row key={fd.key} label={fd.label}><Color value={v} clearable={fd.clearable} onStart={B.begin} onChange={P(fd.key)} /></Row>;
    if (fd.type === 'range') return <Row key={fd.key} label={fd.label}><input type="range" min={fd.min} max={fd.max} step={fd.step} value={v ?? fd.def} onPointerDown={B.begin} onChange={(e) => P(fd.key)(Number(e.target.value))} /><span className="xs muted" style={{ width: 28, textAlign: 'right' }}>{v ?? fd.def}</span></Row>;
    if (fd.type === 'select') return <Row key={fd.key} label={fd.label}><select className="select" value={v} onChange={(e) => one((cl) => { cl.props[fd.key] = e.target.value; })}>{fd.options.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></Row>;
    if (fd.type === 'emoji') return <div key={fd.key}><Row label={fd.label}><input className="input" value={v || ''} onFocus={B.begin} onChange={(e) => P(fd.key)(e.target.value)} /></Row><div className="row" style={{ flexWrap: 'wrap', gap: 2, marginBottom: 8 }}>{EMOJIS.map((em) => <button key={em} className="btn ghost icon sm" onClick={() => one((cl) => { cl.props[fd.key] = em; })}>{em}</button>)}</div></div>;
    if (fd.type === 'textarea') return <div key={fd.key} style={{ marginBottom: 7 }}><label className="label xs">{fd.label}</label><textarea className="input" style={{ fontSize: 12 }} rows={fd.rows || 3} value={v || ''} onFocus={B.begin} onChange={(e) => P(fd.key)(e.target.value)} />{hint}</div>;
    return <div key={fd.key}><Row label={fd.label}><input className="input" type={fd.type === 'datetime' ? 'datetime-local' : fd.type === 'number' ? 'number' : 'text'} min={fd.min} max={fd.max} value={v ?? ''} onFocus={B.begin} onChange={(e) => P(fd.key)(fd.type === 'number' ? Number(e.target.value) : e.target.value)} /></Row>{hint}</div>;
  };
  const fxRow = (label, key, list, defDur) => (
    <div className="p2" key={key}>
      <select className="select" style={{ height: 26, fontSize: 12, borderRadius: 6, padding: '0 20px 0 6px' }} value={(c[key] && c[key].type) || 'none'} onChange={(e) => B.setFx(sel, key, e.target.value)} title={label}>{list.map(([a, b]) => <option key={a} value={a}>{label}: {b}</option>)}</select>
      <Num label="Süre" suffix="sn" step={0.1} min={0.1} max={5} value={(c[key] && c[key].dur) || defDur} onStart={B.begin} onChange={(v) => up((cl) => { if (cl[key]) cl[key].dur = v; })} />
    </div>
  );

  if (hidden) return <div className="bld-props" style={{ width: 30, alignItems: 'center', paddingTop: 6 }}><button className="btn ghost icon sm" title="Özellikler" onClick={() => setHidden(false)}><PanelRight size={13} /></button></div>;
  return (
    <div className={'bld-props' + (c ? ' wide' : '')}>
      <div className="pan-h"><span className="row" style={{ gap: 6 }}><PanelRight size={12} />Özellikler</span><button className="btn ghost icon sm" onClick={() => setHidden(true)}><X size={12} /></button></div>
      <div style={{ overflow: 'auto', flex: 1 }}>
        <Sec title="Ekran" defOpen={!c}>
          <Row label="Yön"><Seg full value={portrait ? 'p' : 'l'} onChange={(v) => { if ((v === 'p') !== portrait) resize(data.height, data.width); }} options={[{ value: 'l', label: 'Yatay', icon: <RectangleHorizontal size={12} /> }, { value: 'p', label: 'Dikey', icon: <RectangleVertical size={12} /> }]} /></Row>
          <div className="p-hint">Ekranlar bu listeyi burada ayarlandığı yönde gösterir.</div>
          <Row label="Boyut"><select className="select" value={preset ? preset.label : ''} onChange={(e) => { const s = SIZES.find((x) => x.label === e.target.value); if (s) resize(portrait ? s.h : s.w, portrait ? s.w : s.h); }}>
            {!preset && <option value="">Özel • {data.width} × {data.height}</option>}{SIZES.map((s) => <option key={s.label} value={s.label}>{s.label} • {portrait ? s.h : s.w} × {portrait ? s.w : s.h}</option>)}</select></Row>
          <div className="row" style={{ gap: 5, marginBottom: 7 }}>
            <div className="num grow"><span>W</span><input type="number" value={w} onChange={(e) => setW(e.target.value)} /><span>px</span></div>
            <div className="num grow"><span>H</span><input type="number" value={h} onChange={(e) => setH(e.target.value)} /><span>px</span></div>
          </div>
          <button className="btn sm" style={{ width: '100%', marginBottom: 7 }} disabled={Number(w) === data.width && Number(h) === data.height} onClick={() => resize(Number(w), Number(h))}>Uygula</button>
          <div className="p-hint">Ekranlar listeyi kendi boyutlarına sığdırır. Farklı bir oranda yerleşim bozulmadan içine sığdırılır.</div>
          <Row label="Arka plan"><Color value={data.background} onStart={B.begin} onChange={(v) => B.live((d) => { d.background = v; })} /></Row>
          <div className="p-hint" style={{ marginBottom: 0 }}>Ekranın hiçbir öğenin kaplamadığı kısmını doldurur.</div>
        </Sec>
        {!c && <div className="p-sec muted small" style={{ border: 0 }}>Düzenlemek için bir klip seçin.</div>}
        {c && <>
          <Sec title={TYPE_LABEL[c.type] + (c.type === 'widget' && widgetDef(c.props.kind) ? ' • ' + widgetDef(c.props.kind).label : '')}>
            <Row label="Ad"><input className="input" value={c.name} onFocus={B.begin} onChange={(e) => up((cl) => { cl.name = e.target.value; })} /></Row>
            <div className="p2">
              <Num label="Başl." suffix="sn" step={0.1} min={0} value={c.start} onStart={B.begin} onChange={(v) => up((cl, l) => { cl.start = round2(v); settle(l, cl.id); })} />
              <Num label="Süre" suffix="sn" step={0.1} min={0.5} value={c.duration} onStart={B.begin} onChange={(v) => up((cl, l) => { cl.duration = round2(v); settle(l, cl.id); })} />
            </div>
            <div className="row" style={{ gap: 4 }}>
              <span className="xs muted grow">Katman {f.li + 1}</span>
              <button className="btn icon sm" title="Bir üst katmana" onClick={() => moveLayer(1)}><ArrowUp size={12} /></button>
              <button className="btn icon sm" title="Bir alt katmana" onClick={() => moveLayer(-1)}><ArrowDown size={12} /></button>
            </div>
          </Sec>
          <Sec title="Konum ve boyut">
            <div className="p2"><Num label="X" value={c.x} onStart={B.begin} onChange={(v) => up((cl) => { cl.x = v; })} /><Num label="Y" value={c.y} onStart={B.begin} onChange={(v) => up((cl) => { cl.y = v; })} /></div>
            <div className="p2"><Num label="G" min={10} value={c.w} onStart={B.begin} onChange={(v) => up((cl) => { cl.w = v; })} /><Num label="Y" min={10} value={c.h} onStart={B.begin} onChange={(v) => up((cl) => { cl.h = v; })} /></div>
            <div className="row" style={{ gap: 3, marginBottom: 7 }}>
              {[[AlignStartVertical, 'x', 0, 'Sola'], [AlignCenterVertical, 'x', 1, 'Yatay ortala'], [AlignEndVertical, 'x', 2, 'Sağa'], [AlignStartHorizontal, 'y', 0, 'Üste'], [AlignCenterHorizontal, 'y', 1, 'Dikey ortala'], [AlignEndHorizontal, 'y', 2, 'Alta']].map(([Ic, ax, pos, tt]) => <button key={tt} className="btn icon sm" title={tt} onClick={() => align(ax, pos)}><Ic size={12} /></button>)}
            </div>
            <button className="btn sm" style={{ width: '100%', marginBottom: 7 }} onClick={() => one((cl) => { cl.x = 0; cl.y = 0; cl.w = data.width; cl.h = data.height; })}><Maximize size={11} />Tam Ekran</button>
            <Row label="Opaklık"><input type="range" min="0" max="1" step="0.05" value={c.opacity ?? 1} onPointerDown={B.begin} onChange={(e) => up((cl) => { cl.opacity = Number(e.target.value); })} /><span className="xs muted" style={{ width: 28, textAlign: 'right' }}>{Math.round((c.opacity ?? 1) * 100)}%</span></Row>
            <div className="p2"><Num label="Köşe" min={0} value={c.radius || 0} onStart={B.begin} onChange={(v) => up((cl) => { cl.radius = v; })} /><Num label="Açı" suffix="°" min={-360} max={360} value={c.rotation || 0} onStart={B.begin} onChange={(v) => up((cl) => { cl.rotation = v; })} /></div>
          </Sec>
          <Sec title="İçerik">
            {(c.type === 'image' || c.type === 'video') && <>
              <Row label="Medya"><select className="select" value={c.props.src || ''} onChange={(e) => { const m = B.media.find((x) => x.src === e.target.value); one((cl, l) => { cl.props.src = e.target.value; cl.props.mediaId = m && m.id; if (m) { cl.name = m.name; const v = m.mime.startsWith('video/'); cl.type = v ? 'video' : 'image'; if (v && m.duration) { cl.duration = round2(m.duration); cl.props.trimStart = 0; settle(l, cl.id); } } }); }}>
                <option value="">Seçin…</option>{B.media.map((m) => <option key={m.id} value={m.src}>{m.name}</option>)}</select></Row>
              <Row label="Sığdırma"><select className="select" value={c.props.fit || 'cover'} onChange={(e) => one((cl) => { cl.props.fit = e.target.value; })}><option value="cover">Doldur (kırp)</option><option value="contain">Sığdır</option><option value="fill">Uzat</option></select></Row>
              {c.type === 'video' && <>
                <Row label="Sessiz"><input type="checkbox" checked={!!c.props.muted} onChange={(e) => one((cl) => { cl.props.muted = e.target.checked; })} /></Row>
                {!c.props.muted && <Row label="Ses"><input type="range" min="0" max="1" step="0.05" value={c.props.volume ?? 1} onPointerDown={B.begin} onChange={(e) => P('volume')(Number(e.target.value))} /></Row>}
                <div className="p-hint">Klip videodan uzunsa video başa sarar; kısaysa kesilir.</div>
              </>}
            </>}
            {c.type === 'web' && <>
              <div style={{ marginBottom: 7 }}><label className="label xs">Adres</label><input className="input" style={{ height: 26, fontSize: 12 }} value={c.props.url || ''} onFocus={B.begin} onChange={(e) => P('url')(e.target.value)} /></div>
              {!/^https?:\/\//.test(c.props.url || '') && <div className="err xs">Adres http:// veya https:// ile başlamalıdır.</div>}
              {((c.props.url || '').match(/\?/g) || []).length > 1 && <div className="err xs">Birden fazla “?” var. İlk parametre ? ile, sonrakiler &amp; ile eklenir: …/?rotate=270&amp;noshorts</div>}
              <Row label="Yakınlık"><input type="range" min="0.25" max="3" step="0.05" value={c.props.zoom || 1} onPointerDown={B.begin} onChange={(e) => P('zoom')(Number(e.target.value))} /><span className="xs muted" style={{ width: 28, textAlign: 'right' }}>{Math.round((c.props.zoom || 1) * 100)}%</span></Row>
            </>}
            {c.type === 'playlist' && <Row label="Liste"><select className="select" value={c.props.playlistId || ''} onChange={(e) => { const p = B.lists.find((x) => x.id == e.target.value); one((cl) => { cl.props.playlistId = Number(e.target.value); if (p) cl.name = p.name; }); }}>{B.lists.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Row>}
            {c.type === 'text' && <>
              <textarea className="input" style={{ fontSize: 12, marginBottom: 7 }} rows={3} value={c.props.text || ''} onFocus={B.begin} onChange={(e) => P('text')(e.target.value)} />
              <Row label="Yazı tipi"><select className="select" value={c.props.font || ''} onChange={(e) => one((cl) => { cl.props.font = e.target.value; })}>{FONTS.map(([a, b]) => <option key={b} value={a}>{b}</option>)}</select></Row>
              <div className="p2"><Num label="Boyut" min={6} value={c.props.size || 80} onStart={B.begin} onChange={P('size')} />
                <select className="select" style={{ height: 26, fontSize: 12, borderRadius: 6, padding: '0 20px 0 6px' }} value={c.props.weight || 700} onChange={(e) => one((cl) => { cl.props.weight = Number(e.target.value); })}>{[[300, 'İnce'], [400, 'Normal'], [600, 'Yarı kalın'], [700, 'Kalın'], [900, 'Çok kalın']].map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></div>
              <Row label="Hizalama"><Seg value={c.props.align || 'center'} onChange={(v) => one((cl) => { cl.props.align = v; })} options={[{ value: 'left', label: 'Sol' }, { value: 'center', label: 'Orta' }, { value: 'right', label: 'Sağ' }]} /></Row>
              <Row label="Dikey"><Seg value={c.props.valign || 'middle'} onChange={(v) => one((cl) => { cl.props.valign = v; })} options={[{ value: 'top', label: 'Üst' }, { value: 'middle', label: 'Orta' }, { value: 'bottom', label: 'Alt' }]} /></Row>
              <Row label="Renk"><Color value={c.props.color} onStart={B.begin} onChange={P('color')} /></Row>
              <Row label="Arka plan"><Color value={c.props.bg} clearable onStart={B.begin} onChange={P('bg')} /></Row>
              <div className="p2"><Num label="Boşluk" min={0} value={c.props.padding || 0} onStart={B.begin} onChange={P('padding')} /><Num label="Satır" step={0.05} min={0.7} max={3} value={c.props.lineHeight || 1.2} onStart={B.begin} onChange={P('lineHeight')} /></div>
              <Row label="Gölge"><input type="checkbox" checked={!!c.props.shadow} onChange={(e) => one((cl) => { cl.props.shadow = e.target.checked; })} /><span className="xs muted">İtalik</span><input type="checkbox" checked={!!c.props.italic} onChange={(e) => one((cl) => { cl.props.italic = e.target.checked; })} /></Row>
            </>}
            {c.type === 'shape' && <>
              <Row label="Şekil"><select className="select" value={c.props.shape || 'rect'} onChange={(e) => one((cl) => { cl.props.shape = e.target.value; })}>{SHAPES.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></Row>
              <Row label="Dolgu"><Color value={c.props.fill} onStart={B.begin} onChange={P('fill')} /></Row>
              <Row label="Çizgi"><Color value={c.props.stroke} clearable onStart={B.begin} onChange={(v) => up((cl) => { cl.props.stroke = v; if (v && !cl.props.strokeWidth) cl.props.strokeWidth = 4; })} /></Row>
              {c.props.stroke && <Row label="Kalınlık"><input type="range" min="0" max="60" value={c.props.strokeWidth || 0} onPointerDown={B.begin} onChange={(e) => P('strokeWidth')(Number(e.target.value))} /></Row>}
            </>}
            {c.type === 'widget' && widgetDef(c.props.kind) && widgetDef(c.props.kind).fields.map(field)}
          </Sec>
          <Sec title="Animasyon ve geçiş">
            {fxRow('Giriş', 'animIn', ANIM_IN, 0.6)}
            {fxRow('Çıkış', 'animOut', ANIM_OUT, 0.6)}
            {fxRow('Geçiş', 'transition', TRANSITIONS, 0.8)}
            <div className="p-hint" style={{ marginBottom: 0 }}>Geçiş, aynı katmandaki önceki klipten bu klibe geçerken oynar.</div>
          </Sec>
        </>}
      </div>
    </div>
  );
}
