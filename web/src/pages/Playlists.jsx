import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, RefreshCw, PenSquare, MonitorUp, Pencil, Copy, Trash2, RectangleHorizontal, RectangleVertical } from 'lucide-react';
import { api, fmtDur, fmtDate } from '../api.js';
import { PageHead } from '../Layout.jsx';
import { Menu, Modal, Seg, toast, toastErr, confirmDialog, promptDialog, useLoad } from '../ui.jsx';
import { SendModal } from '../modals.jsx';

export function NewPlaylistModal({ onClose }) {
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [o, setO] = useState('landscape');
  const go = async () => {
    try { const p = await api('/playlists', { body: { name: name.trim() || 'Yeni Oynatma Listesi', orientation: o } }); nav(`/dashboard/playlists/${p.id}/builder`); }
    catch (e) { toastErr(e); }
  };
  return (
    <Modal title="Oynatma Listesi Oluştur" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Vazgeç</button><button className="btn primary" onClick={go}>Oluştur</button></>}>
      <div className="field"><label className="label">Ad</label><input className="input" autoFocus value={name} placeholder="Örn. Menü" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} /></div>
      <div className="field"><label className="label">Ekran yönü</label>
        <Seg full value={o} onChange={setO} options={[{ value: 'landscape', label: 'Yatay', icon: <RectangleHorizontal size={14} /> }, { value: 'portrait', label: 'Dikey', icon: <RectangleVertical size={14} /> }]} /></div>
    </Modal>
  );
}

export default function Playlists() {
  const [rows, reload] = useLoad(() => api('/playlists'));
  const [q, setQ] = useState('');
  const [sel, setSel] = useState([]);
  const [create, setCreate] = useState(false);
  const [send, setSend] = useState(null);
  const list = (rows || []).filter((p) => !q || (p.name + p.id).toLowerCase().includes(q.toLowerCase()));
  const rename = async (p) => { const n = await promptDialog({ title: 'Yeniden Adlandır', value: p.name, ok: 'Kaydet' }); if (n) { await api('/playlists/' + p.id, { method: 'PUT', body: { name: n } }).catch(toastErr); reload(); } };
  const del = async (ps) => {
    if (!(await confirmDialog({ title: 'Sil', text: ps.length === 1 ? `"${ps[0].name}" silinecek. Bu işlem geri alınamaz.` : `${ps.length} oynatma listesi silinecek.`, ok: 'Sil', danger: true }))) return;
    for (const p of ps) await api('/playlists/' + p.id, { method: 'DELETE' }).catch(toastErr);
    setSel([]); reload();
  };
  return (
    <>
      <PageHead title="Oynatma Listeleri" count={(rows || []).length}>
        <button className="btn ghost" onClick={() => setCreate(true)}><Plus size={14} />Oynatma Listesi Oluştur</button>
      </PageHead>
      <div className="toolbar">
        <div className="search"><Search size={14} /><input className="input" placeholder="Kimlik veya oynatma listesi adına göre ara" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {sel.length > 0 && <button className="btn danger" onClick={() => del(list.filter((p) => sel.includes(p.id)))}><Trash2 size={14} />Sil ({sel.length})</button>}
        <button className="btn icon" onClick={reload}><RefreshCw size={14} /></button>
      </div>
      {rows && !list.length ? <div className="card empty"><b>Oynatma listesi yok</b>Görsel, video ve widget'ları bir zaman çizelgesinde sıralayın.<br /><button className="btn primary" style={{ marginTop: 12 }} onClick={() => setCreate(true)}><Plus size={14} />Oynatma Listesi Oluştur</button></div> : (
        <div className="card">
          <table className="table">
            <thead><tr><th className="chk"><input type="checkbox" checked={list.length > 0 && sel.length === list.length} onChange={(e) => setSel(e.target.checked ? list.map((p) => p.id) : [])} /></th><th>Ad</th><th className="opt">Boyut</th><th>Süre</th><th className="opt">Oluşturulma</th><th className="act">Aksiyonlar</th></tr></thead>
            <tbody>{list.map((p) => (
              <tr key={p.id}>
                <td><input type="checkbox" checked={sel.includes(p.id)} onChange={() => setSel(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id])} /></td>
                <td><Link to={`/dashboard/playlists/${p.id}/builder`} style={{ fontWeight: 600 }}>{p.name}</Link></td>
                <td className="opt muted">{p.width}×{p.height}</td>
                <td>{fmtDur(p.duration)}</td>
                <td className="opt muted">{fmtDate(p.created_at)}</td>
                <td className="act">
                  <Link className="btn" to={`/dashboard/playlists/${p.id}/builder`}><PenSquare size={13} />Düzenleyiciyi Aç</Link>
                  <Menu items={[
                    { icon: <MonitorUp size={14} />, label: 'Ekrana Gönder', onClick: () => setSend(p) },
                    { icon: <Pencil size={14} />, label: 'Yeniden Adlandır', onClick: () => rename(p) },
                    { icon: <Copy size={14} />, label: 'Kopyasını Oluştur', onClick: () => api(`/playlists/${p.id}/duplicate`, { method: 'POST' }).then(() => { toast('Kopya oluşturuldu'); reload(); }).catch(toastErr) },
                    '-',
                    { icon: <Trash2 size={14} />, label: 'Sil', danger: true, onClick: () => del([p]) },
                  ]} />
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {rows && <div className="foot">Toplam {rows.length} öğeden {list.length} tanesi gösteriliyor</div>}
      {create && <NewPlaylistModal onClose={() => setCreate(false)} />}
      {send && <SendModal playlistId={send.id} name={send.name} onClose={() => setSend(null)} />}
    </>
  );
}
