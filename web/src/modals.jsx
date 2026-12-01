import React, { useEffect, useState } from 'react';
import { MonitorSmartphone, Pencil, Sun } from 'lucide-react';
import { api } from './api.js';
import { Modal, Seg, TagInput, toast, toastErr } from './ui.jsx';
import Preview from './Preview.jsx';

export const ORIENT = [['default', 'Varsayılan'], ['0', 'Yatay (0°)'], ['90', 'Dikey (90°)'], ['180', 'Ters Yatay (180°)'], ['270', 'Dikey (270°)']];
export const devName = (d) => d.name || '—';

const Row = ({ label, children }) => <div className="row" style={{ padding: '12px 0', borderTop: '1px solid var(--line)', alignItems: 'flex-start' }}><span className="muted" style={{ width: 110, paddingTop: 6 }}>{label}</span><div className="grow">{children}</div></div>;

/* Cihaz ayarları penceresi */
export function DeviceEditModal({ device, onClose, onSaved, allTags = [] }) {
  const [f, setF] = useState({ name: device.name, content_type: device.content_type, playlist_id: device.playlist_id || '', schedule_id: device.schedule_id || '', tags: device.tags, orientation: device.orientation, brightness_mode: device.brightness_mode, brightness: device.brightness });
  const [lists, setLists] = useState([]);
  const [scheds, setScheds] = useState([]);
  const [editName, setEditName] = useState(false);
  useEffect(() => { api('/playlists').then(setLists).catch(() => {}); api('/schedules').then(setScheds).catch(() => {}); }, []);
  const up = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const save = async () => {
    try { const d = await api('/devices/' + device.id, { method: 'PATCH', body: f }); toast('Değişiklikler kaydedildi'); onSaved && onSaved(d); onClose(); }
    catch (e) { toastErr(e); }
  };
  return (
    <Modal title="" onClose={onClose} width={400}>
      <div style={{ textAlign: 'center', padding: '0 0 16px' }}>
        <div style={{ width: 40, height: 40, border: '1px solid var(--line)', borderRadius: 10, display: 'grid', placeItems: 'center', margin: '0 auto 14px' }}><MonitorSmartphone size={18} /></div>
        {editName
          ? <input className="input" style={{ maxWidth: 220 }} autoFocus value={f.name} placeholder="Cihaz adı" onChange={(e) => up('name', e.target.value)} onBlur={() => setEditName(false)} onKeyDown={(e) => e.key === 'Enter' && setEditName(false)} />
          : <button className="link" onClick={() => setEditName(true)}>{f.name || '—'} <Pencil size={12} /></button>}
        <div className="small" style={{ marginTop: 8 }}><span className={device.online ? 'online' : 'offline'}><span className={'dot' + (device.online ? '' : ' off')} /> {device.online ? 'Çevrimiçi' : 'Çevrimdışı'}</span> <span className="muted">• {ORIENT.find((o) => o[0] === f.orientation)[1]}</span></div>
      </div>
      <Row label="İçerik"><select className="select" value={f.content_type} onChange={(e) => up('content_type', e.target.value)}><option value="playlist">Oynatma Listesi</option><option value="schedule">Zamanlama</option></select></Row>
      {f.content_type === 'playlist'
        ? <Row label="Oynatma Listesi"><select className="select" value={f.playlist_id} onChange={(e) => up('playlist_id', e.target.value)}><option value="">Seçilmedi</option>{lists.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Row>
        : <Row label="Zamanlama"><select className="select" value={f.schedule_id} onChange={(e) => up('schedule_id', e.target.value)}><option value="">Seçilmedi</option>{scheds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Row>}
      <Row label="Etiketler"><TagInput value={f.tags} onChange={(v) => up('tags', v)} suggestions={allTags} /><div className="muted xs" style={{ marginTop: 6 }}>Ekranlarınızı konum, kat veya ekran yönü gibi ortak özelliklere göre gruplayın. Aynı etiketteki tüm ekranlara tek seferde içerik atayabilirsiniz.</div></Row>
      <Row label="Ekran yönü"><select className="select" value={f.orientation} onChange={(e) => up('orientation', e.target.value)}>{ORIENT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Row>
      <Row label="Parlaklık">
        <div className="row">
          <Seg value={f.brightness_mode} onChange={(v) => up('brightness_mode', v)} options={[{ value: 'auto', label: 'Otomatik' }, { value: 'manual', label: 'Elle' }]} />
          {f.brightness_mode === 'manual' && <><input type="range" min="0" max="100" className="grow" style={{ accentColor: 'var(--primary)', minWidth: 0 }} value={f.brightness} onChange={(e) => up('brightness', Number(e.target.value))} /><span className="small row" style={{ gap: 3, width: 46 }}><Sun size={12} />{f.brightness}%</span></>}
        </div>
      </Row>
      <button className="btn primary block" style={{ marginTop: 8 }} onClick={save}>Değişiklikleri Kaydet</button>
      <button className="btn ghost block" onClick={onClose}>Vazgeç</button>
    </Modal>
  );
}

/* Cihaz eşleme */
export function PairModal({ code: initial = '', onClose, onPaired }) {
  const [code, setCode] = useState(initial);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const go = async () => {
    setErr('');
    try { const d = await api('/devices/pair', { body: { code, name } }); toast('Cihaz eşlendi'); onPaired && onPaired(d); onClose(); }
    catch (e) { setErr(e.message); }
  };
  return (
    <Modal title="Cihaz Eşle" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Vazgeç</button><button className="btn primary" disabled={code.replace(/\s/g, '').length < 6} onClick={go}>Eşle</button></>}>
      <p className="muted" style={{ marginTop: 0 }}>Oynatıcının kurulu olduğu ekran açıldığında 6 haneli bir kod gösterir. Kodu buraya yazın.</p>
      <div className="field"><label className="label">Eşleme kodu</label>
        <input className="input" autoFocus value={code} maxLength={6} placeholder="ABC123" style={{ height: 52, fontSize: 24, letterSpacing: '.3em', textAlign: 'center', fontWeight: 700, textTransform: 'uppercase' }} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && go()} /></div>
      <div className="field"><label className="label">Cihaz adı (isteğe bağlı)</label><input className="input" value={name} placeholder="Örn. Salon Ekranı" onChange={(e) => setName(e.target.value)} /></div>
      {err && <div className="err">{err}</div>}
      <p className="muted xs">Ekranınız yok mu? Denemek için <a className="link" href="/player" target="_blank" rel="noreferrer">tarayıcı oynatıcısını</a> yeni sekmede açabilirsiniz.</p>
    </Modal>
  );
}

/* Ekrana Gönder: liste veya zamanlamayı ekranlara/etiketlere ata */
export function SendModal({ playlistId, scheduleId, name, onClose }) {
  const [devs, setDevs] = useState(null);
  const [ids, setIds] = useState([]);
  const [tags, setTags] = useState([]);
  useEffect(() => { api('/devices').then(setDevs).catch(() => setDevs([])); }, []);
  const allTags = [...new Set((devs || []).flatMap((d) => d.tags))];
  const tog = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const go = async () => {
    try { const r = await api('/devices/assign', { body: { deviceIds: ids, tags, playlist_id: playlistId, schedule_id: scheduleId } }); toast(`${r.count} ekrana gönderildi`); onClose(); }
    catch (e) { toastErr(e); }
  };
  return (
    <Modal title="Ekrana Gönder" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Vazgeç</button><button className="btn primary" disabled={!ids.length && !tags.length} onClick={go}>Gönder</button></>}>
      <p className="muted" style={{ marginTop: 0 }}><b style={{ color: 'var(--text)' }}>{name}</b> seçtiğiniz ekranlarda oynatılacak.</p>
      {devs && !devs.length && <div className="empty"><b>Henüz ekran yok</b>Önce Cihazlar sayfasından bir ekran eşleyin.</div>}
      {allTags.length > 0 && <><div className="label">Etikete göre</div><div className="row" style={{ flexWrap: 'wrap', marginBottom: 12 }}>{allTags.map((t) => <button key={t} className={'btn sm' + (tags.includes(t) ? ' on' : '')} onClick={() => tog(tags, setTags, t)}>{t}</button>)}</div></>}
      {devs && devs.length > 0 && <div className="label">Ekranlar</div>}
      {(devs || []).map((d) => (
        <label key={d.id} className="kv" style={{ cursor: 'pointer', padding: '8px 2px' }}>
          <span className="row" style={{ color: 'var(--text)' }}><input type="checkbox" checked={ids.includes(d.id) || d.tags.some((t) => tags.includes(t))} onChange={() => tog(ids, setIds, d.id)} /><b>{d.name || d.id.slice(0, 8)}</b></span>
          <span className={d.online ? 'online small' : 'offline small'}><span className={'dot' + (d.online ? '' : ' off')} /> {d.online ? 'Çevrimiçi' : 'Çevrimdışı'}</span>
        </label>
      ))}
    </Modal>
  );
}

/* Ekranı Gör: cihazdan canlı görüntü ister; gelmezse içeriğin canlı önizlemesini gösterir */
export function ScreenModal({ device, onClose }) {
  const [shot, setShot] = useState(null);
  const [lists, setLists] = useState(null);
  const [waiting, setWaiting] = useState(true);
  useEffect(() => {
    let dead = false, since = Date.now(), n = 0;
    api(`/devices/${device.id}/command`, { body: { type: 'screenshot' } }).catch(() => {});
    api('/playlists?full=1').then(setLists).catch(() => setLists([]));
    const i = setInterval(async () => {
      n++;
      try {
        const d = await api('/devices/' + device.id);
        if (d.screenshot_at >= since - 2000) {
          const r = await fetch(`/api/devices/${device.id}/screenshot`, { headers: { Authorization: 'Bearer ' + localStorage.getItem('xp.jwt') } });
          if (r.ok && !dead) { setShot(URL.createObjectURL(await r.blob())); setWaiting(false); clearInterval(i); }
        }
      } catch {}
      if (n > 7) { setWaiting(false); clearInterval(i); }
    }, 1500);
    return () => { dead = true; clearInterval(i); };
  }, [device.id]);
  const pid = device.now_playing.playlistId || device.playlist_id;
  const pl = lists && lists.find((p) => p.id == pid);
  return (
    <Modal title={`Ekranı Gör — ${devName(device)}`} onClose={onClose} width={720}>
      {shot ? <img src={shot} alt="" style={{ width: '100%', borderRadius: 8, display: 'block', background: '#000' }} />
        : pl ? <Preview data={pl.data} lists={lists} style={{ width: '100%', height: 420 }} />
        : <div className="empty">{waiting ? 'Görüntü bekleniyor…' : 'Bu ekranda gösterilecek içerik yok.'}</div>}
      <p className="muted xs" style={{ marginBottom: 0 }}>{shot ? 'Cihazdan alınan canlı ekran görüntüsü.' : waiting ? 'Cihazdan ekran görüntüsü isteniyor…' : pl ? 'Cihaz ekran görüntüsü göndermedi (çevrimdışı ya da tarayıcı oynatıcısı). Atanan içeriğin canlı önizlemesi gösteriliyor.' : ''}</p>
    </Modal>
  );
}
