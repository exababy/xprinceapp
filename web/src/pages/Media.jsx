import React, { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Upload, RefreshCw, List, LayoutGrid, Eye, Download, Pencil, Trash2, Film } from 'lucide-react';
import { api, uploadMedia, fmtBytes, fmtDate, fmtDur } from '../api.js';
import { PageHead } from '../Layout.jsx';
import { Menu, Modal, toast, toastErr, confirmDialog, promptDialog, useLoad } from '../ui.jsx';

// Yükleme kuyruğu: her dosyanın ilerlemesi ayrı gösterilir
export function useUploader(onDone) {
  const [jobs, setJobs] = useState([]);
  const upload = async (files) => {
    const list = [...files].filter((f) => /^(image|video)\//.test(f.type) && /\.(jpe?g|png|gif|webp|avif|bmp|mp4|m4v|mov|webm|mkv|ogv)$/i.test(f.name));
    if (list.length < files.length) toast('Yalnızca görsel (JPG, PNG, GIF, WebP) ve video (MP4, MOV, WebM) dosyaları yüklenebilir', true);
    for (const f of list) {
      const id = Math.random();
      setJobs((j) => [...j, { id, name: f.name, p: 0 }]);
      try { await uploadMedia(f, (p) => setJobs((j) => j.map((x) => (x.id === id ? { ...x, p } : x)))); }
      catch (e) { toastErr(e); }
      setJobs((j) => j.filter((x) => x.id !== id));
      onDone && onDone();
    }
  };
  const ui = jobs.length > 0 && (
    <div className="card" style={{ padding: 10, marginBottom: 10 }}>
      {jobs.map((j) => <div key={j.id} style={{ marginBottom: 6 }}><div className="row small" style={{ justifyContent: 'space-between' }}><span className="trunc">{j.name}</span><span className="muted">{Math.round(j.p * 100)}%</span></div><div className="prog"><i style={{ width: j.p * 100 + '%' }} /></div></div>)}
    </div>
  );
  return { upload, ui, busy: jobs.length > 0 };
}

export const MediaThumb = ({ m, className = 'thumb' }) => m.thumbSrc ? <img className={className} src={m.thumbSrc} alt="" loading="lazy" /> : <span className={className} style={{ display: 'grid', placeItems: 'center' }}><Film size={14} /></span>;

export default function Media() {
  const [sp] = useSearchParams();
  const [rows, reload] = useLoad(() => api('/media'));
  const [q, setQ] = useState(sp.get('q') || '');
  const [view, setView] = useState(localStorage.getItem('xp.mediaview') || 'list');
  const [sel, setSel] = useState([]);
  const [pv, setPv] = useState(null);
  const [over, setOver] = useState(false);
  const file = useRef();
  const up = useUploader(reload);
  const list = (rows || []).filter((m) => !q || (m.name + m.original + m.mime).toLowerCase().includes(q.toLowerCase()));
  const setV = (v) => { setView(v); localStorage.setItem('xp.mediaview', v); };
  const rename = async (m) => { const n = await promptDialog({ title: 'Yeniden Adlandır', value: m.name, ok: 'Kaydet' }); if (n) { await api('/media/' + m.id, { method: 'PATCH', body: { name: n } }).catch(toastErr); reload(); } };
  const del = async (ms) => {
    if (!(await confirmDialog({ title: 'Sil', text: ms.length === 1 ? `"${ms[0].name}" silinecek.` : `${ms.length} dosya silinecek.`, ok: 'Sil', danger: true }))) return;
    let r = await api('/media/delete', { body: { ids: ms.map((m) => m.id) } }).catch(toastErr);
    if (r && r.blocked.length) {
      const txt = r.blocked.map((b) => `${b.name}: ${b.used.join(', ')}`).join(' • ');
      if (await confirmDialog({ title: 'Dosya kullanımda', text: `Şu oynatma listelerinde kullanılıyor — ${txt}. Yine de silinsin mi? Bu listelerde boş görünecek.`, ok: 'Yine de Sil', danger: true }))
        await api('/media/delete', { body: { ids: r.blocked.map((b) => b.id), force: true } }).catch(toastErr);
    }
    setSel([]); reload();
  };
  const menu = (m) => [
    { icon: <Download size={14} />, label: 'İndir', onClick: () => { const a = document.createElement('a'); a.href = m.src; a.download = m.original || m.name; a.click(); } },
    { icon: <Pencil size={14} />, label: 'Yeniden Adlandır', onClick: () => rename(m) },
    '-',
    { icon: <Trash2 size={14} />, label: 'Sil', danger: true, onClick: () => del([m]) },
  ];
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); up.upload(e.dataTransfer.files); }} style={{ minHeight: '100%' }}>
      <PageHead title="Medya" count={(rows || []).length}>
        <button className="btn ghost" onClick={() => file.current.click()}><Upload size={14} />Medya Yükle</button>
        <input ref={file} type="file" multiple accept="image/*,video/*" hidden onChange={(e) => { up.upload(e.target.files); e.target.value = ''; }} />
      </PageHead>
      <div className="toolbar">
        <div className="search"><Search size={14} /><input className="input" placeholder="Dosya adı veya içerik türüne göre ara" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {sel.length > 0 && <button className="btn danger" onClick={() => del(list.filter((m) => sel.includes(m.id)))}><Trash2 size={14} />Sil ({sel.length})</button>}
        <div className="seg"><button className={view === 'list' ? 'on' : ''} onClick={() => setV('list')}><List size={14} /></button><button className={view === 'grid' ? 'on' : ''} onClick={() => setV('grid')}><LayoutGrid size={14} /></button></div>
        <button className="btn icon" onClick={reload}><RefreshCw size={14} /></button>
      </div>
      {up.ui}
      {rows && !list.length ? (
        <div className={'card empty' + (over ? ' drop' : '')}><b>{rows.length ? 'Eşleşen dosya yok' : 'Medya kütüphanesi boş'}</b>Görsel ve videoları buraya sürükleyin ya da bilgisayarınızdan seçin.<br /><button className="btn primary" style={{ marginTop: 12 }} onClick={() => file.current.click()}><Upload size={14} />Medya Yükle</button></div>
      ) : view === 'list' ? (
        <div className={'card' + (over ? ' drop' : '')}>
          <table className="table">
            <thead><tr><th className="chk"><input type="checkbox" checked={list.length > 0 && sel.length === list.length} onChange={(e) => setSel(e.target.checked ? list.map((m) => m.id) : [])} /></th><th style={{ width: 60 }} /><th>Ad</th><th className="opt">Dosya adı</th><th className="opt">Tür</th><th>Boyut</th><th className="opt">Oluşturulma</th><th className="act">Aksiyonlar</th></tr></thead>
            <tbody>{list.map((m) => (
              <tr key={m.id}>
                <td><input type="checkbox" checked={sel.includes(m.id)} onChange={() => setSel(sel.includes(m.id) ? sel.filter((x) => x !== m.id) : [...sel, m.id])} /></td>
                <td style={{ cursor: 'pointer' }} onClick={() => setPv(m)}><MediaThumb m={m} /></td>
                <td style={{ fontWeight: 600 }}>{m.name}</td>
                <td className="opt muted">{m.original}</td>
                <td className="opt muted">{m.mime}{m.width ? ` • ${m.width}×${m.height}` : ''}{m.duration ? ` • ${fmtDur(m.duration)}` : ''}</td>
                <td>{fmtBytes(m.size)}</td>
                <td className="opt muted">{fmtDate(m.created_at)}</td>
                <td className="act"><button className="btn icon" title="Önizle" onClick={() => setPv(m)}><Eye size={14} /></button><Menu items={menu(m)} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="tiles">
          {list.map((m) => (
            <div className="tile" key={m.id}>
              <div className="pv" onClick={() => setPv(m)}>{m.thumbSrc ? <img src={m.thumbSrc} alt="" loading="lazy" /> : <Film size={22} className="muted" />}</div>
              <div className="tb"><input type="checkbox" checked={sel.includes(m.id)} onChange={() => setSel(sel.includes(m.id) ? sel.filter((x) => x !== m.id) : [...sel, m.id])} /><span className="grow trunc" style={{ fontWeight: 600 }}>{m.name}</span><Menu items={menu(m)}><button className="btn icon sm">⋮</button></Menu></div>
            </div>
          ))}
        </div>
      )}
      {rows && <div className="foot">Toplam {rows.length} öğeden {list.length} tanesi gösteriliyor</div>}
      {pv && (
        <Modal title={pv.name} onClose={() => setPv(null)} width={860}>
          {pv.mime.startsWith('video/') ? <video src={pv.src} controls autoPlay style={{ width: '100%', maxHeight: '70vh', background: '#000', borderRadius: 8 }} /> : <img src={pv.src} alt="" style={{ width: '100%', maxHeight: '70vh', objectFit: 'contain', background: 'var(--soft)', borderRadius: 8 }} />}
          <p className="muted small" style={{ marginBottom: 0 }}>{pv.original} • {pv.mime} • {fmtBytes(pv.size)}{pv.width ? ` • ${pv.width}×${pv.height}` : ''}{pv.duration ? ` • ${fmtDur(pv.duration)}` : ''}</p>
        </Modal>
      )}
    </div>
  );
}
