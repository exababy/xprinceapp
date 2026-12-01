// Oynatma listesi verisi üzerinde (taslak kopyada) çalışan yardımcılar
import { uid } from './catalog.js';

export const round2 = (v) => Math.round(v * 100) / 100;
export function findClip(d, id) {
  for (let li = 0; li < d.layers.length; li++) {
    const clip = d.layers[li].clips.find((c) => c.id === id);
    if (clip) return { clip, layer: d.layers[li], li };
  }
  return null;
}
// Katmandaki çakışmaları giderir: klipler başlangıca göre sıralanır, çakışan sağa itilir
export function settle(layer, movedId) {
  layer.clips.sort((a, b) => a.start - b.start || (a.id === movedId ? -1 : b.id === movedId ? 1 : 0));
  let end = 0;
  for (const c of layer.clips) {
    if (c.start < end - 1e-6) c.start = end;
    c.start = round2(Math.max(0, c.start));
    c.duration = round2(c.duration);
    end = c.start + c.duration;
  }
}
export const isFree = (layer, s, e, skipId) => !layer.clips.some((c) => c.id !== skipId && c.start < e - 1e-6 && c.start + c.duration > s + 1e-6);
export const layerEnd = (layer) => layer.clips.reduce((m, c) => Math.max(m, c.start + c.duration), 0);
export function newLayer(d) {
  const l = { id: uid(), name: 'Katman ' + (d.layers.length + 1), visible: true, locked: false, clips: [] };
  d.layers.push(l);
  return l;
}
// İçeriğin üzerine binen öğeler (yazı, şekil, widget) için boş bir üst katman bulur ya da açar
export function overlayLayer(d, s, e) {
  for (let i = 1; i < d.layers.length; i++) if (!d.layers[i].locked && isFree(d.layers[i], s, e)) return d.layers[i];
  return newLayer(d);
}
export function splitClip(d, id, t) {
  const f = findClip(d, id);
  if (!f) return null;
  const c = f.clip, off = round2(t - c.start);
  if (off < 0.2 || c.duration - off < 0.2) return null;
  const b = JSON.parse(JSON.stringify(c));
  b.id = uid();
  b.start = round2(c.start + off);
  b.duration = round2(c.duration - off);
  b.animIn = null; b.transition = null;
  if (c.type === 'video') b.props.trimStart = round2((c.props.trimStart || 0) + off);
  c.duration = off;
  c.animOut = null;
  f.layer.clips.push(b);
  settle(f.layer);
  return b.id;
}

// Düzenleyici saati: oynatma konumu React dışında tutulur ki her karede tüm arayüz yeniden çizilmesin
export function createClock() {
  let t = 0, playing = false, raf = 0, last = 0;
  const subs = new Set();
  const emit = () => subs.forEach((f) => f());
  const c = {
    dur: 0,
    get t() { return t; },
    get playing() { return playing; },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    seek(v) { t = Math.max(0, Math.min(v, Math.max(0, c.dur - 0.02))); emit(); },
    play() {
      if (playing || c.dur <= 0) return;
      if (t >= c.dur - 0.05) t = 0;
      playing = true; last = performance.now();
      const step = (n) => { t += (n - last) / 1000; last = n; if (t >= c.dur) t = 0; emit(); raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
      emit();
    },
    pause() { if (!playing) return; playing = false; cancelAnimationFrame(raf); emit(); },
    toggle() { playing ? c.pause() : c.play(); },
  };
  return c;
}
