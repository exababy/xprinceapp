import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, Plus, ArrowRight, CircleCheck, ListVideo, Sparkles, GraduationCap, Film } from 'lucide-react';
import { api, fmtDur, fmtAgo } from '../api.js';
import { PageHead } from '../Layout.jsx';
import { useAuth } from '../auth.jsx';
import { useLoad } from '../ui.jsx';
import Preview from '../Preview.jsx';
import { useUploader } from './Media.jsx';
import { NewPlaylistModal } from './Playlists.jsx';
import { TUTORIALS } from './Tutorials.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [devs] = useLoad(() => api('/devices'), [], 5000);
  const [lists] = useLoad(() => api('/playlists?full=1'));
  const [media, reloadMedia] = useLoad(() => api('/media'));
  const [create, setCreate] = useState(false);
  const file = useRef();
  const up = useUploader(reloadMedia);
  const D = devs || [], L = lists || [], M = media || [];
  const online = D.filter((d) => d.online);
  const hr = new Date().getHours();
  const hello = hr < 6 ? 'İyi geceler' : hr < 12 ? 'Günaydın' : hr < 18 ? 'İyi günler' : 'İyi akşamlar';
  const done = (user.prefs.tutorials || []).length;
  const Stat = ({ label, value, sub, ok }) => (
    <div style={{ padding: '12px 16px', borderLeft: '1px solid var(--line)', borderBottom: ok ? '2px solid var(--ok)' : '2px solid transparent' }}>
      <div className="muted small">{ok && <span className="dot" style={{ marginRight: 6 }} />}{label}</div>
      <div style={{ fontSize: 22, fontWeight: 650, color: ok ? 'var(--ok)' : undefined }}>{value}{sub && <small className="muted" style={{ fontSize: 12, fontWeight: 500 }}> {sub}</small>}</div>
    </div>
  );
  return (
    <>
      <PageHead title={`${hello}, ${user.name.split(' ')[0]}`}>
        <button className="btn ghost" onClick={() => file.current.click()}><Upload size={14} />Medya Yükle</button>
        <button className="btn ghost" onClick={() => setCreate(true)}><Plus size={14} />Yeni Oynatma Listesi</button>
        <input ref={file} type="file" multiple accept="image/*,video/*" hidden onChange={(e) => { up.upload(e.target.files); e.target.value = ''; }} />
      </PageHead>
      {up.ui}
      <div className="card grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', gap: 0, overflow: 'hidden', marginBottom: 12 }}>
        <Stat label="Cihazlar" value={D.length} /><Stat label="Çevrimiçi" value={online.length} sub={'/ ' + D.length} ok /><Stat label="Oynatma Listeleri" value={L.length} /><Stat label="Medya Dosyaları" value={M.length} />
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', marginBottom: 12 }}>
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-h"><span>Şu An Oynatılıyor<small>Ekranlarınızda o an gösterilenlere canlı bakış</small></span><Link className="link" to="/dashboard/devices">Cihazları Yönet <ArrowRight size={14} /></Link></div>
          <div className="card-b row" style={{ flexWrap: 'wrap', gap: 12, minHeight: 190, alignItems: 'flex-start' }}>
            {!D.length && <div className="empty grow">Henüz ekran yok. <Link className="link" to="/dashboard/devices?pair">Cihaz eşleyin</Link></div>}
            {D.map((d) => {
              const p = L.find((x) => x.id == (d.now_playing.playlistId || d.playlist_id));
              return (
                <div key={d.id} className="card" style={{ width: 250, overflow: 'hidden', cursor: 'pointer' }} onClick={() => nav('/dashboard/devices/' + d.id)}>
                  {p && d.online ? <Preview data={p.data} lists={L} style={{ height: 140, borderRadius: 0 }} /> : <div style={{ height: 140, background: '#111', color: '#888', display: 'grid', placeItems: 'center' }} className="small">{d.online ? 'İçerik yok' : 'Çevrimdışı'}</div>}
                  <div className="row" style={{ padding: '8px 10px' }}><span className={'dot' + (d.online ? '' : ' off')} /><b className="grow trunc">{d.name || d.id}</b><span className="muted xs">{fmtAgo(d.last_seen)}</span></div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="card">
          <div className="card-h"><span>Dikkat Gerektirenler<small>Çevrimdışı olan ekranlar</small></span></div>
          <div className="card-b">
            {D.filter((d) => !d.online).map((d) => <Link key={d.id} to={'/dashboard/devices/' + d.id} className="kv" style={{ padding: '8px 0' }}><b><span className="dot off" style={{ marginRight: 7 }} />{d.name || d.id.slice(0, 8)}</b><span className="muted xs">{fmtAgo(d.last_seen)}</span></Link>)}
            {!D.some((d) => !d.online) && <div className="empty row" style={{ justifyContent: 'center', color: 'var(--text)' }}><CircleCheck size={15} color="var(--ok)" />Tüm ekranlar sorunsuz</div>}
          </div>
        </div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', marginBottom: 12 }}>
        <div className="card">
          <div className="card-h"><span>Son Oynatma Listeleri<small>Son düzenlenenler</small></span><Link className="link" to="/dashboard/playlists">Tüm Oynatma Listeleri <ArrowRight size={14} /></Link></div>
          <div className="card-b" style={{ minHeight: 130 }}>
            {L.slice(0, 5).map((p) => <Link key={p.id} to={`/dashboard/playlists/${p.id}/builder`} className="kv" style={{ padding: '8px 0' }}><b className="row"><ListVideo size={14} className="muted" />{p.name}</b><span className="muted xs">{fmtDur(p.duration)} &nbsp; {fmtAgo(p.updated_at)}</span></Link>)}
            {!L.length && <div className="empty">Henüz oynatma listesi yok</div>}
          </div>
        </div>
        <div className="card">
          <div className="card-h"><span>Son Yüklenenler</span><Link className="link" to="/dashboard/media">Medya Kütüphanesi <ArrowRight size={14} /></Link></div>
          <div className="card-b row" style={{ minHeight: 130, flexWrap: 'wrap', gap: 10 }}>
            {M.slice(0, 4).map((m) => <Link key={m.id} to="/dashboard/media" style={{ width: 150, height: 96, borderRadius: 8, overflow: 'hidden', background: 'var(--soft)', border: '1px solid var(--line)', display: 'grid', placeItems: 'center' }}>{m.thumbSrc ? <img src={m.thumbSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <Film className="muted" />}</Link>)}
            {!M.length && <div className="empty grow">Henüz medya yok</div>}
          </div>
        </div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))' }}>
        <div className="card">
          <div className="card-h"><span>Yenilikler</span></div>
          <div className="card-b">
            <div className="kv" style={{ padding: '6px 0' }}><b className="row"><Sparkles size={14} className="muted" />Gelişmiş oynatma listesi editörü</b><span className="badge">v1.0</span></div>
            <div className="muted small">Katmanlar, widget'lar, animasyonlar ve geçişler artık her oynatma listesinde.</div>
          </div>
        </div>
        <div className="card">
          <div className="card-h"><span>Eğitimler</span><Link className="link" to="/dashboard/tutorials">Devam Et <ArrowRight size={14} /></Link></div>
          <div className="card-b"><div className="row" style={{ marginBottom: 8 }}><GraduationCap size={15} className="muted" /><b>{done}/{TUTORIALS.length} tamamlandı</b></div><div className="prog"><i style={{ width: (done / TUTORIALS.length) * 100 + '%' }} /></div></div>
        </div>
      </div>
      {create && <NewPlaylistModal onClose={() => setCreate(false)} />}
    </>
  );
}
