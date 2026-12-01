import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Eye, Pencil, RefreshCw, List, LayoutGrid, Link2, MonitorPlay, BarChart3, Crosshair, RotateCw, Wifi, Trash2, ListVideo, CalendarClock } from 'lucide-react';
import { api, fmtAgo } from '../api.js';
import { PageHead } from '../Layout.jsx';
import { Menu, toast, toastErr, confirmDialog, useLoad } from '../ui.jsx';
import { DeviceEditModal, PairModal, ScreenModal, devName } from '../modals.jsx';
import Preview from '../Preview.jsx';

export default function Devices() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [devs, reload] = useLoad(() => api('/devices'), [], 5000);
  const [lists] = useLoad(() => api('/playlists?full=1'));
  const [scheds] = useLoad(() => api('/schedules'));
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [tag, setTag] = useState('');
  const [view, setView] = useState(localStorage.getItem('xp.devview') || 'list');
  const [sel, setSel] = useState([]);
  const [edit, setEdit] = useState(null);
  const [screen, setScreen] = useState(null);
  const [pair, setPair] = useState(sp.get('pair') != null ? sp.get('pair') || '' : null);
  useEffect(() => { localStorage.setItem('xp.devview', view); }, [view]);

  const all = devs || [];
  const tags = [...new Set(all.flatMap((d) => d.tags))];
  const rows = all.filter((d) => (!q || (d.name + d.id).toLowerCase().includes(q.toLowerCase())) && (!status || (status === 'on') === d.online) && (!tag || d.tags.includes(tag)));
  const cmd = (d, type, msg) => api(`/devices/${d.id}/command`, { body: { type } }).then(() => toast(msg)).catch(toastErr);
  const remove = async (list) => {
    if (!(await confirmDialog({ title: 'Cihazı Kaldır', text: `${list.length} cihaz hesabınızdan kaldırılacak. Ekran yeniden eşleme kodu gösterecek.`, ok: 'Kaldır', danger: true }))) return;
    for (const d of list) await api('/devices/' + d.id, { method: 'DELETE' }).catch(toastErr);
    setSel([]); reload();
  };
  const content = (d) => {
    if (d.content_type === 'schedule') { const s = (scheds || []).find((x) => x.id === d.schedule_id); return s ? <span className="badge"><CalendarClock size={11} />{s.name}</span> : <span className="muted">—</span>; }
    const p = (lists || []).find((x) => x.id === d.playlist_id);
    return p ? <span className="badge"><ListVideo size={11} />{p.name}</span> : <span className="muted">—</span>;
  };
  const menu = (d) => [
    { icon: <MonitorPlay size={14} />, label: 'Ekranı Gör', onClick: () => setScreen(d) },
    { icon: <BarChart3 size={14} />, label: 'Telemetri', onClick: () => nav('/dashboard/devices/' + d.id) },
    '-',
    { icon: <Crosshair size={14} />, label: 'Cihazı Bul', onClick: () => cmd(d, 'identify', 'Ekranda 10 saniye boyunca işaret gösteriliyor') },
    { icon: <RotateCw size={14} />, label: 'Ekranı Yenile', onClick: () => cmd(d, 'reload', 'Ekran yenileniyor') },
    { icon: <Wifi size={14} />, label: 'WiFi Değiştir', onClick: () => cmd(d, 'wifi', 'Cihazda WiFi ayarları açılıyor') },
    '-',
    { icon: <Trash2 size={14} />, label: 'Cihazı Kaldır', danger: true, onClick: () => remove([d]) },
  ];
  const playing = (d) => (lists || []).find((p) => p.id == (d.now_playing.playlistId || d.playlist_id));

  return (
    <>
      <PageHead title="Cihazlar" count={all.length}>
        <button className="btn ghost" onClick={() => setPair('')}><Link2 size={14} />Cihaz Eşle</button>
      </PageHead>
      <div className="toolbar">
        <div className="search"><Search size={14} /><input className="input" placeholder="Ad veya cihaz kimliği ara" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="select hide-m" style={{ width: 140 }} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Tüm Durumlar</option><option value="on">Çevrimiçi</option><option value="off">Çevrimdışı</option></select>
        <select className="select hide-m" style={{ width: 130 }} value={tag} onChange={(e) => setTag(e.target.value)}><option value="">Etiketler</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>
        <div className="seg"><button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}><List size={14} /></button><button className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}><LayoutGrid size={14} /></button></div>
        <button className="btn icon" title="Yenile" onClick={reload}><RefreshCw size={14} /></button>
      </div>
      {sel.length > 0 && (
        <div className="toolbar"><span className="badge">{sel.length} seçili</span>
          <button className="btn sm" onClick={() => all.filter((d) => sel.includes(d.id)).forEach((d) => cmd(d, 'reload', 'Ekranlar yenileniyor'))}><RotateCw size={12} />Yenile</button>
          <button className="btn sm danger" onClick={() => remove(all.filter((d) => sel.includes(d.id)))}><Trash2 size={12} />Kaldır</button></div>
      )}
      {devs && !rows.length ? (
        <div className="card empty"><b>{all.length ? 'Eşleşen cihaz yok' : 'Henüz cihaz yok'}</b>{!all.length && <>Ekranınıza oynatıcıyı kurun ve ekranda görünen kodla eşleyin.<br /><button className="btn primary" style={{ marginTop: 12 }} onClick={() => setPair('')}><Link2 size={14} />Cihaz Eşle</button></>}</div>
      ) : view === 'list' ? (
        <div className="card">
          <table className="table">
            <thead><tr><th className="chk"><input type="checkbox" checked={rows.length > 0 && sel.length === rows.length} onChange={(e) => setSel(e.target.checked ? rows.map((d) => d.id) : [])} /></th>
              <th>Ad</th><th>Durum</th><th className="opt">Cihaz Kimliği</th><th>Zamanlama / Liste</th><th className="opt">Etiketler</th><th className="opt">Son Görülme</th><th className="act">Aksiyonlar</th></tr></thead>
            <tbody>{rows.map((d) => (
              <tr key={d.id}>
                <td><input type="checkbox" checked={sel.includes(d.id)} onChange={() => setSel(sel.includes(d.id) ? sel.filter((x) => x !== d.id) : [...sel, d.id])} /></td>
                <td><Link to={'/dashboard/devices/' + d.id} style={{ fontWeight: 600 }}>{devName(d)}</Link></td>
                <td><span className={d.online ? 'online' : 'offline'}><span className={'dot' + (d.online ? '' : ' off')} /> {d.online ? 'Çevrimiçi' : 'Çevrimdışı'}</span></td>
                <td className="opt"><span className="badge mono">{d.id.slice(0, 8)}…</span></td>
                <td>{content(d)}</td>
                <td className="opt">{d.tags.map((t) => <span key={t} className="badge" style={{ marginRight: 4 }}>{t}</span>)}</td>
                <td className="opt muted">{fmtAgo(d.last_seen)}</td>
                <td className="act">
                  <Link className="btn icon" title="Detay" to={'/dashboard/devices/' + d.id}><Eye size={14} /></Link>
                  <button className="btn icon" title="Düzenle" onClick={() => setEdit(d)}><Pencil size={14} /></button>
                  <Menu items={menu(d)} />
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="tiles" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>
          {rows.map((d) => (
            <div className="tile" key={d.id}>
              <div className="pv" onClick={() => nav('/dashboard/devices/' + d.id)}>{playing(d) ? <Preview data={playing(d).data} lists={lists} style={{ width: '100%', height: '100%', borderRadius: 0 }} /> : <span className="muted small">İçerik yok</span>}</div>
              <div className="tb"><span className={'dot' + (d.online ? '' : ' off')} /><b className="grow trunc">{devName(d)}</b><button className="btn icon sm" onClick={() => setEdit(d)}><Pencil size={12} /></button><Menu items={menu(d)}><button className="btn icon sm">⋮</button></Menu></div>
            </div>
          ))}
        </div>
      )}
      {devs && <div className="foot">Toplam {all.length} öğeden {rows.length} tanesi gösteriliyor</div>}
      {edit && <DeviceEditModal device={edit} allTags={tags} onClose={() => setEdit(null)} onSaved={reload} />}
      {screen && <ScreenModal device={screen} onClose={() => setScreen(null)} />}
      {pair != null && <PairModal code={pair} onClose={() => { setPair(null); setSp({}); }} onPaired={(d) => { reload(); setEdit(d); }} />}
    </>
  );
}
