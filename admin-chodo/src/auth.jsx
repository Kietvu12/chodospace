import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setApiToken } from './api';

const TOKEN_KEY = 'chodo_admin_token';
const USER_KEY = 'chodo_admin_user';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const initialToken = localStorage.getItem(TOKEN_KEY) || '';
setApiToken(initialToken);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(initialToken);
  const [user, setUser] = useState(() => readStoredUser());
  const [booting, setBooting] = useState(true);

  const saveSession = useCallback((nextToken, nextUser) => {
    const t = nextToken || '';
    const u = nextUser || null;
    setApiToken(t);
    setToken(t);
    setUser(u);
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_KEY);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        if (!cancelled) setBooting(false);
        return;
      }
      setApiToken(token);
      try {
        const data = await api('/auth/me');
        if (!data.user || data.user.role !== 'admin') {
          saveSession('', null);
        } else {
          saveSession(token, data.user);
        }
      } catch (err) {
        if (err.status === 401 || err.status === 403) saveSession('', null);
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [saveSession, token]);

  const login = useCallback(
    async (email, password) => {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (!data.user || data.user.role !== 'admin') {
        throw new Error('Chỉ tài khoản admin mới vào được');
      }
      saveSession(data.token, data.user);
      return data.user;
    },
    [saveSession],
  );

  const logout = useCallback(() => saveSession('', null), [saveSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      booting,
      isAdmin: Boolean(token && user && user.role === 'admin'),
      login,
      logout,
      saveSession,
    }),
    [token, user, booting, login, logout, saveSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}
