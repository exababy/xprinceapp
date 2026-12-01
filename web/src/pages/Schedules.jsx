import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, RefreshCw, CalendarDays, MonitorUp, Pencil, Copy, Trash2 } from 'lucide-react';
import { api, fmtDate } from '../api.js';
import { PageHead } from '../Layout.jsx';
import { Menu, toast, toastErr, confirmDialog, promptDialog, useLoad } from '../ui.jsx';
import { SendModal } from '../modals.jsx';

export default function Schedules() {
  const nav = useNavigate();
  const [rows, reload] = useLoad(() => api('/schedules'));
  const [q, setQ] = useState('');
  const [send, setSend] = useState(null);
  const list = (rows || []).filter((p) => !q || (p.name + p.id).toLowerCase().includes(q.toLowerCase()));
  const create = async () => {
    const n = await promptDialog({ title: 'Profil Oluştur', placeholder: 'Örn. Kadıköy Şubesi', ok: 'Oluştur' });
    if (n) { const s = await api('/schedules', { body: { name: n } }); nav(`/dashboard/schedules/${s.id}/builder`); }
  };
  const rename = async (p) => { const n = await promptDialog({ title: 'Yeniden Adlandır', value: p.name, ok: 'Kaydet' }); if (n) { await api('/schedules/' + p.id, { method: 'PUT', body: { name: n } }).catch(toastErr); reload(); } };
  const del = async (p) => { if (await confirmDialog({ title: 'Sil', text: `"${p.name}" silinecek.`, ok: 'Sil', danger: true })) { await api('/schedules/' + p.id, { method: 'DELETE' }).catch(toastErr); reload(); } };
  return (
    <>
      <PageHead title="Zamanlamalar" count={(rows || []).length}>
        <button className="btn ghost" onClick={create}><Plus size={14} />Profil Oluştur</button>
      </PageHead>
      <div className="toolbar">
        <div className="search"><Search size={14} /><input className="input" placeholder="Kimlik veya profil adına göre ara" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button className="btn icon" onClick={reload}><RefreshCw size={14} /></button>
      </div>
      {rows && !list.length ? <div className="card empty"><b>Zamanlama yok</b>Kahvaltı menüsü sabah, öğle menüsü öğlen: haftayı bir takvimde planlayın.<br /><button className="btn primary" style={{ marginTop: 12 }} onClick={create}><Plus size={14} />Profil Oluştur</button></div> : (
        <div className="card">
          <table className="table">
            <thead><tr><th>Ad</th><th>Kurallar</th><th className="opt">Oluşturulma</th><th className="act">Aksiyonlar</th></tr></thead>
            <tbody>{list.map((p) => (
              <tr key={p.id}>
                <td><Link to={`/dashboard/schedules/${p.id}/builder`} style={{ fontWeight: 600 }}>{p.name}</Link></td>
                <td>{(p.data.rules || []).length}</td>
                <td className="opt muted">{fmtDate(p.created_at)}</td>
                <td className="act">
                  <Link className="btn" to={`/dashboard/schedules/${p.id}/builder`}><CalendarDays size={13} />Düzenleyiciyi Aç</Link>
                  <Menu items={[
                    { icon: <MonitorUp size={14} />, label: 'Ekrana Gönder', onClick: () => setSend(p) },
                    { icon: <Pencil size={14} />, label: 'Yeniden Adlandır', onClick: () => rename(p) },
                    { icon: <Copy size={14} />, label: 'Kopyasını Oluştur', onClick: () => api(`/schedules/${p.id}/duplicate`, { method: 'POST' }).then(() => { toast('Kopya oluşturuldu'); reload(); }).catch(toastErr) },
                    '-',
                    { icon: <Trash2 size={14} />, label: 'Sil', danger: true, onClick: () => del(p) },
                  ]} />
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {rows && <div className="foot">Toplam {rows.length} öğeden {list.length} tanesi gösteriliyor</div>}
      {send && <SendModal scheduleId={send.id} name={send.name} onClose={() => setSend(null)} />}
    </>
  );
}
