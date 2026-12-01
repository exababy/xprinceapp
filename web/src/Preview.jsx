import React, { useEffect, useRef } from 'react';
import { Stage, playlistDuration } from '../../shared/render.js';
import { api } from './api.js';

export const widgetFetch = (path) => api(path.replace(/^\/api/, ''));

// Bir oynatma listesini kutuya sığdırıp canlı oynatır (panel önizlemeleri)
export default function Preview({ data, lists, still, style, fill = 'contain' }) {
  const box = useRef(), inner = useRef();
  useEffect(() => {
    if (!data) return;
    const st = new Stage(inner.current, { muted: true, fetchJson: widgetFetch, getPlaylist: (id) => (lists || []).find((p) => p.id == id) });
    st.setData(data);
    const dur = playlistDuration(data);
    const fit = () => {
      const r = box.current.getBoundingClientRect();
      const s = fill === 'cover' ? Math.max(r.width / data.width, r.height / data.height) : Math.min(r.width / data.width, r.height / data.height);
      inner.current.style.transform = `scale(${s})`;
      inner.current.style.left = (r.width - data.width * s) / 2 + 'px';
      inner.current.style.top = (r.height - data.height * s) / 2 + 'px';
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current);
    let raf;
    const loop = () => { st.update(still != null ? still : dur > 0 ? (Date.now() / 1000) % dur : 0, still == null); raf = requestAnimationFrame(loop); };
    loop();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); st.destroy(); };
  }, [data, lists, still, fill]);
  return <div className="pv-box" ref={box} style={style}><div className="pv-in" ref={inner} /></div>;
}
