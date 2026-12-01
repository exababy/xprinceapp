import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Login({ register }) {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/dashboard" replace />;
  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try { login(await api(register ? '/auth/register' : '/auth/login', { body: f })); nav('/dashboard'); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  };
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="auth">
      <div className="auth-l">
        <span className="logo" style={{ fontSize: 24 }}>XPrince<i>.</i></span>
        <h2>Tüm ekranlarınızı tek yerden yönetin<span style={{ color: 'var(--accent)' }}>.</span></h2>
        <span className="muted small">Menüler, kampanyalar ve duyurular — her ekranda, her yerde.</span>
      </div>
      <div className="auth-r">
        <form className="auth-box" onSubmit={submit}>
          <h1>{register ? 'Hesap oluşturun' : 'Hesabınıza giriş yapın'}</h1>
          {register && <div className="field"><label className="label">Ad Soyad</label><input className="input" required value={f.name} onChange={on('name')} autoFocus /></div>}
          <div className="field"><label className="label">E-posta</label><input className="input" type="email" required value={f.email} onChange={on('email')} autoFocus={!register} /></div>
          <div className="field"><label className="label">Şifre</label><input className="input" type="password" required minLength={6} value={f.password} onChange={on('password')} /></div>
          {err && <div className="err">{err}</div>}
          <button className="btn primary block" disabled={busy} style={{ marginTop: 10 }}>{register ? 'Kayıt Ol' : 'Giriş Yap'}</button>
          <p className="muted small" style={{ textAlign: 'center', marginTop: 16 }}>
            {register ? <>Zaten hesabınız var mı? <Link className="link" to="/login">Giriş yapın</Link></> : <>Hesabınız yok mu? <Link className="link" to="/register">Kayıt olun</Link></>}
          </p>
        </form>
      </div>
    </div>
  );
}
