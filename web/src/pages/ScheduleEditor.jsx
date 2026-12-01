import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, MonitorUp, Save, Plus, Trash2, Play } from 'lucide-react';
import { api } from '../api.js';
import { resolveSchedule } from '../../../shared/render.js';
import { Modal, Seg, toast, toastErr, useLoad } from '../ui.jsx';
import { SendModal } from '../modals.jsx';

const DAYS = [[1, 'Pzt'], [2, 'Sal'], [3, 'Çar'], [4, 'Per'], [5, 'Cum'], [6, 'Cmt'], [0, 'Paz']];
const COLORS = ['#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#eab308', '#14b8a6', '#ef4444'];
const HH = 36; // bir saatin piksel yüksekliği
const mins = (s) => { const [a, b] = String(s || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
const uid = () => Math.random().toString(36).slice(2, 9);
const PRI = [{ value: 0, label: 'Düşük' }, { value: 5, label: 'Normal' }, { value: 10, label: 'Yüksek' }];

function RuleModal({ rule, lists, onSave, onDelete, onClose }) {
  const [r, setR] = useState(rule);
  const up = (k, v) => setR((o) => ({ ...o, [k]: v }));
  const tog = (d) => up('days', r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d]);
  const single = !!r.dateFrom && r.dateFrom === r.dateTo;
  return (
    <Modal title={rule._new ? 'Kural Ekle' : 'Kuralı Düzenle'} onClose={onClose} width={460}
      footer={<>{!rule._new && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={onDelete}><Trash2 size={13} />Sil</button>}<button className="btn" onClick={onClose}>Vazgeç</button><button className="btn primary" disabled={!r.playlistId || !r.days.length} onClick={() => onSave(r)}>Kaydet</button></>}>
      <div className="field"><label className="label">Oynatma listesi</label>
        <select className="select" value={r.playlistId || ''} onChange={(e) => up('playlistId', Number(e.target.value) || null)}><option value="">Seçin…</option>{lists.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div className="field"><label className="label">Günler</label>
        <div className="row" style={{ flexWrap: 'wrap', gap: 5 }}>{DAYS.map(([d, l]) => <button key={d} type="button" className={'daybtn' + (r.days.includes(d) ? ' on' : '')} onClick={() => tog(d)}>{l}</button>)}</div>
        <div className="row" style={{ marginTop: 7 }}>
          <button className="btn sm" onClick={() => up('days', [0, 1, 2, 3, 4, 5, 6])}>Her gün</button><button className="btn sm" onClick={() => up('days', [1, 2, 3, 4, 5])}>Hafta içi</button><button className="btn sm" onClick={() => up('days', [6, 0])}>Hafta sonu</button>
        </div></div>
      <div className="field"><label className="label">Saat aralığı</label>
        <div className="row"><input className="input" type="time" value={r.start} onChange={(e) => up('start', e.target.value)} /><span className="muted">–</span><input className="input" type="time" value={r.end === '24:00' ? '23:59' : r.end} onChange={(e) => up('end', e.target.value)} /></div>
        <div className="row" style={{ marginTop: 7, flexWrap: 'wrap' }}>
          {[['Tüm gün', '00:00', '24:00'], ['Sabah', '06:00', '12:00'], ['Öğle', '12:00', '17:00'], ['Akşam', '17:00', '24:00']].map(([l, a, b]) => <button key={l} className="btn sm" onClick={() => setR((o) => ({ ...o, start: a, end: b }))}>{l}</button>)}
        </div></div>
      <div className="field"><label className="label">Öncelik <span className="muted">(kurallar çakışırsa yüksek olan oynar)</span></label><Seg full value={r.priority} onChange={(v) => up('priority', v)} options={PRI} /></div>
      <div className="field"><label className="label">Tarih aralığı <span className="muted">(isteğe bağlı — tek günlük kampanya için iki alana aynı tarihi girin)</span></label>
        <div className="row"><input className="input" type="date" value={r.dateFrom || ''} onChange={(e) => up('dateFrom', e.target.value)} /><span className="muted">–</span><input className="input" type="date" value={r.dateTo || ''} onChange={(e) => up('dateTo', e.target.value)} /></div>
        {single && <div className="muted xs" style={{ marginTop: 5 }}>Yalnızca {r.dateFrom} tarihinde geçerli.</div>}</div>
    </Modal>
  );
}

export default function ScheduleEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [data, setData] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [lists] = useLoad(() => api('/playlists'));
  const [rule, setRule] = useState(null);
  const [send, setSend] = useState(false);
  const [now, setNow] = useState(new Date());
  useEffect(() => { api('/schedules/' + id).then((s) => { setName(s.name); setData({ rules: [], defaultPlaylistId: null, ...s.data }); }).catch(() => nav('/dashboard/schedules')); }, [id]);
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(i); }, []);
  if (!data || !lists) return null;
  const change = (d) => { setData(d); setDirty(true); };
  const save = async () => { try { await api('/schedules/' + id, { method: 'PUT', body: { name, data } }); setDirty(false); toast('Kaydedildi'); return true; } catch (e) { toastErr(e); return false; } };
  const pname = (pid) => (lists.find((p) => p.id == pid) || {}).name || 'Silinmiş liste';
  const color = (r) => COLORS[Math.abs(data.rules.indexOf(r)) % COLORS.length];
  const newRule = (day, hour) => setRule({ _new: true, id: uid(), playlistId: lists[0] ? lists[0].id : null, days: day != null ? [day] : [1, 2, 3, 4, 5], start: String(hour ?? 9).padStart(2, '0') + ':00', end: String(Math.min(24, (hour ?? 9) + 3)).padStart(2, '0') + ':00', priority: 5, enabled: true });
  const saveRule = (r) => { const { _new, ...clean } = r; if (clean.end === '23:59') clean.end = '24:00'; change({ ...data, rules: _new ? [...data.rules, clean] : data.rules.map((x) => (x.id === clean.id ? clean : x)) }); setRule(null); };
  const playingId = resolveSchedule(data, now);
  const nowTop = ((now.getHours() * 60 + now.getMinutes()) / 60) * HH;
  return (
    <div className="bld" style={{ gridTemplateRows: '42px 1fr' }}>
      <div className="bld-top">
        <button className="btn ghost icon sm" onClick={() => nav('/dashboard/schedules')}><ArrowLeft size={15} /></button>
        <CalendarClock size={15} />
        <input className="nm" value={name} onChange={(e) => { setName(e.target.value); setDirty(true); }} />
        <div className="grow" />
        <span className="badge hide-m"><Play size={10} />Şu an: {playingId ? pname(playingId) : 'İçerik yok'}</span>
        <button className="btn" onClick={async () => { if (!dirty || (await save())) setSend(true); }}><MonitorUp size={14} />Ekrana Gönder</button>
        <button className="btn primary" onClick={save}><Save size={14} />Kaydet{dirty ? ' •' : ''}</button>
      </div>
      <div className="bld-mid">
        <div className="bld-lib" style={{ width: 280 }}>
          <div className="pan-h"><span>Kurallar</span><button className="btn sm" onClick={() => newRule()}><Plus size={12} />Kural Ekle</button></div>
          <div className="pan-b">
            <label className="label">Varsayılan oynatma listesi</label>
            <select className="select" value={data.defaultPlaylistId || ''} onChange={(e) => change({ ...data, defaultPlaylistId: Number(e.target.value) || null })}><option value="">Yok (ekran boş kalır)</option>{lists.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <p className="hint" style={{ marginTop: 6 }}>Hiçbir kuralın geçerli olmadığı saatlerde bu liste oynar.</p>
            {!data.rules.length && <div className="empty" style={{ padding: 20 }}>Henüz kural yok. Takvimde bir saate tıklayın ya da "Kural Ekle"ye basın.</div>}
            {data.rules.map((r) => (
              <div key={r.id} className="card" style={{ padding: '8px 10px', marginBottom: 7, cursor: 'pointer', borderLeft: `4px solid ${color(r)}`, opacity: r.enabled === false ? 0.5 : 1 }} onClick={() => setRule(r)}>
                <div className="row" style={{ justifyContent: 'space-between' }}><b className="trunc">{pname(r.playlistId)}</b>{playingId === r.playlistId && resolveSchedule({ rules: [r] }, now) && <span className="dot" title="Şu an oynuyor" />}</div>
                <div className="muted xs">{r.start}–{r.end} • {r.days.length === 7 ? 'Her gün' : DAYS.filter(([d]) => r.days.includes(d)).map(([, l]) => l).join(', ')}</div>
                <div className="muted xs">Öncelik: {(PRI.find((p) => p.value === r.priority) || { label: r.priority }).label}{r.dateFrom ? ` • ${r.dateFrom}${r.dateTo && r.dateTo !== r.dateFrom ? ' → ' + r.dateTo : ''}` : ''}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: 10 }}>
          <div className="card cal">
            <div className="dh" />
            {DAYS.map(([d, l]) => <div key={d} className={'dh' + (now.getDay() === d ? ' today' : '')}>{l}</div>)}
            <div className="hours">{[...Array(24)].map((_, h) => <div key={h}>{String(h).padStart(2, '0')}:00</div>)}</div>
            {DAYS.map(([d]) => (
              <div key={d} className="dc" style={{ height: 24 * HH }} onClick={(e) => { if (e.target === e.currentTarget) newRule(d, Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / HH)); }}>
                {data.rules.filter((r) => r.days.includes(d) && r.enabled !== false).sort((a, b) => (a.priority || 0) - (b.priority || 0)).map((r) => {
                  const s = mins(r.start), e = mins(r.end) > s ? mins(r.end) : 1440;
                  return <div key={r.id} className="rule" style={{ top: (s / 60) * HH, height: Math.max(16, ((e - s) / 60) * HH - 1), background: color(r), zIndex: 1, left: 3 + (r.priority >= 10 ? 10 : 0), opacity: r.dateFrom ? 0.82 : 1 }} onClick={() => setRule(r)}>{pname(r.playlistId)}<small>{r.start}–{r.end}{r.dateFrom ? ' • ' + r.dateFrom.slice(5) : ''}</small></div>;
                })}
                {now.getDay() === d && <div className="nowline" style={{ top: nowTop }} />}
              </div>
            ))}
          </div>
        </div>
      </div>
      {rule && <RuleModal rule={rule} lists={lists} onClose={() => setRule(null)} onSave={saveRule} onDelete={() => { change({ ...data, rules: data.rules.filter((x) => x.id !== rule.id) }); setRule(null); }} />}
      {send && <SendModal scheduleId={Number(id)} name={name} onClose={() => setSend(false)} />}
    </div>
  );
}
