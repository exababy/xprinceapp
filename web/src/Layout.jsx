import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutGrid, MonitorSmartphone, CalendarClock, ListVideo, Film, GraduationCap, PanelLeft, Search, Moon, Sun, LogOut, CircleHelp, Download } from 'lucide-react';
import { useAuth } from './auth.jsx';
import { api } from './api.js';
import { Modal } from './ui.jsx';

export const NAV = [
  ['/dashboard', 'Panel', LayoutGrid, true],
  ['/dashboard/devices', 'Cihazlar', MonitorSmartphone],
  ['/dashboard/schedules', 'Zamanlamalar', CalendarClock],
  ['/dashboard/playlists', 'Oynatma Listeleri', ListVideo],
  ['/dashboard/media', 'Medya', Film],
  ['/dashboard/tutorials', 'Eğitimler', GraduationCap],
];

export default function Layout() {
  const { user } = useAuth();
  const [mini, setMini] = useState(localStorage.getItem('xp.mini') === '1');
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="app">
      <aside className={'side' + (mini ? ' mini' : '')}>
        <div className="row hide-m" style={{ justifyContent: 'space-between', padding: '2px 6px' }}>
          <span className="logo hide-mini">XPrince<i>.</i></span>
          <button className="btn ghost icon sm" title="Kenar çubuğu" onClick={() => { localStorage.setItem('xp.mini', mini ? '0' : '1'); setMini(!mini); }}><PanelLeft size={15} /></button>
        </div>
        <div className="user hide-m">
          <div className="avatar">{initials}</div>
          <div className="grow hide-mini"><div className="trunc" style={{ fontWeight: 650 }}>{user.name}</div><div className="trunc muted xs">{user.email}</div></div>
        </div>
        <div className="nav-t hide-mini hide-m">MENÜ</div>
        <nav className="nav">
          {NAV.map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={!!end} title={label}><Icon size={16} /><span className="hide-mini">{label}</span></NavLink>
          ))}
        </nav>
        <div className="grow hide-m" />
        <div className="muted xs hide-mini hide-m" style={{ textAlign: 'center' }}>XPrince Signage | v1</div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}

// Sayfa başlığı: başlık + sayı + sayfaya özel düğmeler + ortak simgeler
export function PageHead({ title, count, children }) {
  const { logout } = useAuth();
  const nav = useNavigate();
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const [search, setSearch] = useState(false);
  const [help, setHelp] = useState(false);
  const flip = () => { const t = theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; localStorage.setItem('xp.theme', t); setTheme(t); };
  useEffect(() => {
    const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setSearch(true); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <div className="head">
      <h1 className="grow trunc">{title}{count != null && <span className="count">{count}</span>}</h1>
      {children}
      {children && <span className="sep" />}
      <button className="btn ghost icon" title="Ara (Ctrl+K)" onClick={() => setSearch(true)}><Search size={15} /></button>
      <span className="sep hide-m" />
      <button className="btn ghost icon" title="Tema" onClick={flip}>{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}</button>
      <button className="btn ghost icon hide-m" title="Yardım" onClick={() => setHelp(true)}><CircleHelp size={15} /></button>
      <button className="btn ghost icon" title="Çıkış" onClick={() => { logout(); nav('/login'); }}><LogOut size={15} /></button>
      {search && <SearchModal onClose={() => setSearch(false)} />}
      {help && <HelpModal onClose={() => setHelp(false)} />}
    </div>
  );
}

function SearchModal({ onClose }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [all, setAll] = useState([]);
  useEffect(() => {
    Promise.all([api('/devices'), api('/playlists'), api('/schedules'), api('/media')]).then(([d, p, s, m]) => setAll([
      ...d.map((x) => ({ k: 'Cihaz', n: x.name || x.id, to: '/dashboard/devices/' + x.id })),
      ...p.map((x) => ({ k: 'Oynatma Listesi', n: x.name, to: `/dashboard/playlists/${x.id}/builder` })),
      ...s.map((x) => ({ k: 'Zamanlama', n: x.name, to: `/dashboard/schedules/${x.id}/builder` })),
      ...m.map((x) => ({ k: 'Medya', n: x.name, to: '/dashboard/media?q=' + encodeURIComponent(x.name) })),
    ])).catch(() => {});
  }, []);
  const res = all.filter((x) => x.n.toLowerCase().includes(q.toLowerCase())).slice(0, 12);
  return (
    <Modal title="Ara" onClose={onClose}>
      <input className="input" autoFocus placeholder="Cihaz, oynatma listesi, zamanlama veya medya ara…" value={q} onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && res[0]) { nav(res[0].to); onClose(); } }} />
      <div style={{ marginTop: 8 }}>
        {res.map((r, i) => (
          <div key={i} className="kv" style={{ cursor: 'pointer', padding: '8px 4px' }} onClick={() => { nav(r.to); onClose(); }}><b className="trunc">{r.n}</b><span className="muted xs">{r.k}</span></div>
        ))}
        {!res.length && <div className="empty">Sonuç yok</div>}
      </div>
    </Modal>
  );
}

function HelpModal({ onClose }) {
  const [info, setInfo] = useState(null);
  useEffect(() => { api('/server-info').then(setInfo).catch(() => {}); }, []);
  const addr = info && (info.ips[0] ? `http://${info.ips[0]}:${info.port}` : location.origin);
  return (
    <Modal title="Yardım" onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>Bir ekranı bağlamak için ekrana oynatıcıyı kurun, açılışta sunucu adresini girin ve ekranda görünen kodu <b>Cihazlar → Cihaz Eşle</b> bölümüne yazın.</p>
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="kv"><span>Sunucu adresi (ekranlar için)</span><b className="mono">{addr || '…'}</b></div>
        <div className="kv"><span>Tarayıcı oynatıcısı</span><a className="link" href="/player" target="_blank" rel="noreferrer">/player</a></div>
        <div className="kv"><span>Android oynatıcı</span><a className="link" href="/download/player.apk"><Download size={13} />APK indir</a></div>
      </div>
      <p className="muted xs">Kısayollar (düzenleyici): Boşluk oynat/durdur • Del sil • Ctrl+Z / Ctrl+Y geri al/yinele • Ctrl+D çoğalt • Ctrl+C / Ctrl+V kopyala/yapıştır • S böl • Ok tuşları kaydır • Ctrl+S kaydet</p>
    </Modal>
  );
}
