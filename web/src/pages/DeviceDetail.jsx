import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Pencil, Play, ChevronRight, MonitorPlay, Crosshair, RotateCw, Wifi, Trash2, MemoryStick, HardDrive, Signal } from 'lucide-react';
import { api, fmtAgo } from '../api.js';
import { PageHead } from '../Layout.jsx';
import { Menu, Sparkline, toast, toastErr, confirmDialog, useLoad } from '../ui.jsx';
import { DeviceEditModal, ScreenModal, ORIENT, devName } from '../modals.jsx';
import Preview from '../Preview.jsx';

const ISSUE = { stall: 'video başlamıyor ya da takılıyor', 1: 'yükleme iptal edildi', 2: 'ağ hatası: dosya indirilemedi', 3: 'çözme hatası: cihaz bu videoyu çözemiyor', 4: 'bu video biçimi cihazda desteklenmiyor' };
const upt = (s) => { if (!s) return ['—', '']; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return [h, m]; };

export default function DeviceDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [d, reload] = useLoad(() => api('/devices/' + id), [id], 5000);
  const [lists] = useLoad(() => api('/playlists?full=1'));
  const [scheds] = useLoad(() => api('/schedules'));
  const [edit, setEdit] = useState(false);
  const [screen, setScreen] = useState(false);
  if (!d) return <PageHead title="Cihazlar" />;
  const info = d.info || {}, np = d.now_playing || {};
  const pl = (lists || []).find((p) => p.id == (np.playlistId || d.playlist_id));
  const sched = d.content_type === 'schedule' && (scheds || []).find((s) => s.id === d.schedule_id);
  const cmd = (type, msg) => api(`/devices/${d.id}/command`, { body: { type } }).then(() => toast(msg)).catch(toastErr);
  const [uh, um] = upt(info.uptime);
  const tel = d.telemetry || [];
  return (
    <>
      <PageHead title={<><Link to="/dashboard/devices" className="muted" style={{ fontWeight: 500 }}>Cihazlar</Link> <ChevronRight size={14} style={{ verticalAlign: -1 }} className="muted" /> {devName(d)} <span className={'badge ' + (d.online ? 'online' : 'offline')} style={{ marginLeft: 8, verticalAlign: 3 }}><span className={'dot' + (d.online ? '' : ' off')} />{d.online ? 'Çevrimiçi' : 'Çevrimdışı'}</span> <span className="badge mono hide-m" style={{ verticalAlign: 3 }}>{d.id.slice(0, 8)}…</span></>}>
        <button className="btn ghost icon" title="Düzenle" onClick={() => setEdit(true)}><Pencil size={14} /></button>
        <Menu items={[
          { icon: <MonitorPlay size={14} />, label: 'Ekranı Gör', onClick: () => setScreen(true) },
          { icon: <Crosshair size={14} />, label: 'Cihazı Bul', onClick: () => cmd('identify', 'Ekranda işaret gösteriliyor') },
          { icon: <RotateCw size={14} />, label: 'Ekranı Yenile', onClick: () => cmd('reload', 'Ekran yenileniyor') },
          { icon: <Wifi size={14} />, label: 'WiFi Değiştir', onClick: () => cmd('wifi', 'Cihazda WiFi ayarları açılıyor') },
          '-',
          { icon: <Trash2 size={14} />, label: 'Cihazı Kaldır', danger: true, onClick: async () => { if (await confirmDialog({ title: 'Cihazı Kaldır', text: 'Bu cihaz hesabınızdan kaldırılacak.', ok: 'Kaldır', danger: true })) { await api('/devices/' + d.id, { method: 'DELETE' }); nav('/dashboard/devices'); } } },
        ]}><button className="btn ghost icon">⋮</button></Menu>
      </PageHead>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
        <div className="card" style={{ gridColumn: 'span 1' }}>
          <div style={{ padding: 12, display: 'grid', placeItems: 'center', background: 'var(--soft)', borderRadius: '12px 12px 0 0', cursor: 'pointer' }} onClick={() => setScreen(true)}>
            {pl ? <Preview data={pl.data} lists={lists} style={{ width: '100%', height: 360, background: 'transparent' }} /> : <div className="empty" style={{ height: 360, display: 'grid', placeItems: 'center' }}>Bu ekrana içerik atanmadı</div>}
          </div>
          <div className="row" style={{ padding: '10px 14px', borderTop: '1px solid var(--line)' }}>
            <span className="btn icon sm" style={{ pointerEvents: 'none' }}><Play size={12} /></span>
            <div><div style={{ fontWeight: 650 }}>{np.playlist || (pl && pl.name) || '—'}</div><div className="muted xs">{d.online ? np.clip || '' : 'Çevrimdışı'}</div></div>
          </div>
          {d.online && np.issue && (
            <div className="err" style={{ padding: '0 14px 10px', margin: 0 }}>
              Cihaz bu videoyu oynatamıyor: <b>{np.issue.clip}</b> — {ISSUE[np.issue.code] || 'bilinmeyen hata'}{np.issue.local ? ' (cihazdaki kopya)' : ' (sunucudan akış)'}{np.issue.msg ? ` • ${np.issue.msg}` : ''}
            </div>
          )}
        </div>
        <div className="col" style={{ gap: 12 }}>
          <div className="card">
            <div className="card-h">Durum</div>
            <div className="kv"><span>Son Görülme</span><b>{d.online && <span className="dot" style={{ marginRight: 6 }} />}{fmtAgo(d.last_seen)}</b></div>
            <div className="kv"><span>Ağ</span><b>{info.network || '—'}</b></div>
            <div className="kv"><span>IP Adresi</span><b className="mono">{info.ip || '—'}</b></div>
            <div className="kv"><span>Uygulama Sürümü</span><b>{info.appVersion || '—'}</b></div>
          </div>
          <div className="card">
            <div className="card-h">Ayarlar<button className="link" onClick={() => setEdit(true)}><Pencil size={12} />Düzenle</button></div>
            <div className="kv"><span>{sched ? 'Zamanlama' : 'Oynatma Listesi'}</span><b>{sched ? sched.name : (lists || []).find((p) => p.id === d.playlist_id)?.name || '—'}</b></div>
            <div className="kv"><span>Ekran Yönü</span><b>{ORIENT.find((o) => o[0] === d.orientation)[1]}</b></div>
            <div className="kv"><span>Parlaklık</span><b>{d.brightness_mode === 'auto' ? 'Otomatik' : d.brightness + '%'}</b></div>
            <div className="kv"><span>Çözünürlük</span><b>{info.resolution || '—'}</b></div>
            <div className="kv"><span>Etiketler</span><span>{d.tags.length ? d.tags.map((t) => <span key={t} className="badge" style={{ marginLeft: 4, color: 'var(--text)' }}>{t}</span>) : '—'}</span></div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <div className="card-h">Donanım</div>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="kv"><span>Platform</span><b>{info.platform || '—'}</b></div>
          <div className="kv"><span>Model</span><b>{info.model || (info.userAgent ? 'Tarayıcı' : '—')}</b></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <div className="card-h">Sağlık<span className="muted xs" style={{ fontWeight: 400 }}>Son güncelleme: {fmtAgo(d.last_seen)}</span></div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 0 }}>
          {[['Çalışma Süresi', uh === '—' ? '—' : <>{uh} <small className="muted">sa</small> {um} <small className="muted">dk</small></>], ['Boş Depolama', info.freeStorage != null ? <>{info.freeStorage} <small className="muted">GB</small></> : '—'], ['Boş Bellek', info.freeMem != null ? <>{info.freeMem} <small className="muted">MB</small></> : '—']].map(([l, v], i) => (
            <div key={l} style={{ padding: '12px 14px', borderLeft: i ? '1px solid var(--line)' : 0, borderBottom: '1px solid var(--line)' }}><div className="muted xs">{l}</div><div style={{ fontSize: 20, fontWeight: 700 }}>{v}</div></div>
          ))}
          {[[<MemoryStick size={12} />, 'Bellek', tel.map((t) => t.mem), '#f59e0b', info.freeMem != null ? info.freeMem + ' MB' : ''], [<HardDrive size={12} />, 'Depolama', tel.map((t) => t.storage), '#8b5cf6', info.freeStorage != null ? info.freeStorage + ' GB' : ''], [<Signal size={12} />, 'WiFi Sinyali', tel.map((t) => t.wifi), '#3b82f6', info.wifiSignal != null ? info.wifiSignal + ' dBm' : '']].map(([ic, l, vals, col, cur], i) => (
            <div key={l} style={{ borderLeft: i ? '1px solid var(--line)' : 0, overflow: 'hidden', borderRadius: i === 0 ? '0 0 0 12px' : i === 2 ? '0 0 12px 0' : 0 }}>
              <div className="row small" style={{ justifyContent: 'space-between', padding: '10px 14px 2px' }}><span className="row muted" style={{ gap: 5 }}>{ic}{l}</span><b>{cur}</b></div>
              <Sparkline values={vals} color={col} />
            </div>
          ))}
        </div>
      </div>
      {edit && <DeviceEditModal device={d} onClose={() => setEdit(false)} onSaved={reload} />}
      {screen && <ScreenModal device={d} onClose={() => setScreen(false)} />}
    </>
  );
}
