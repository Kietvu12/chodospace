import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setToken } from './api';

const TOKEN_KEY = 'chodo_customer_token';
const USER_KEY = 'chodo_customer_user';
const AuthContext = createContext(null);

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

const initialToken = localStorage.getItem(TOKEN_KEY) || '';
setToken(initialToken);

export function AuthProvider({ children }) {
  const [token, setTok] = useState(initialToken);
  const [user, setUser] = useState(() => readUser());
  const [booting, setBooting] = useState(true);

  const save = useCallback((t, u) => {
    const next = t || '';
    setToken(next);
    setTok(next);
    setUser(u || null);
    if (next) localStorage.setItem(TOKEN_KEY, next);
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
      setToken(token);
      try {
        const data = await api('/auth/me');
        if (!data.user || data.user.role !== 'customer') save('', null);
        else save(token, data.user);
      } catch (err) {
        if (err.status === 401 || err.status === 403) save('', null);
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [save, token]);

  const login = useCallback(async (email, password) => {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!data.user || data.user.role !== 'customer') {
      throw new Error('Tài khoản này không phải khách hàng');
    }
    save(data.token, data.user);
    return data;
  }, [save]);

  const register = useCallback(async (payload) => {
    const data = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    save(data.token, data.user);
    return data;
  }, [save]);

  const logout = useCallback(() => save('', null), [save]);

  const value = useMemo(
    () => ({
      token,
      user,
      booting,
      isCustomer: Boolean(token && user && user.role === 'customer'),
      login,
      register,
      logout,
    }),
    [token, user, booting, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
