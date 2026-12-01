import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me').then((r) => setUser(r.user)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  const login = (r) => { setToken(r.token); setUser(r.user); };
  const logout = () => { setToken(''); setUser(null); };
  const savePrefs = (prefs) => api('/auth/me', { method: 'PATCH', body: { prefs } }).then((r) => setUser(r.user));
  return <Ctx.Provider value={{ user, loading, login, logout, savePrefs, setUser }}>{children}</Ctx.Provider>;
}
