import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { authApi } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('quadra_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('quadra_token')));

  /** Đăng nhập */
  const login = useCallback(async (username, password) => {
    const res = await authApi.login({ username, password });
    localStorage.setItem('quadra_token', res.token);
    localStorage.setItem('quadra_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  }, []);

  /** Đăng xuất */
  const logout = useCallback(() => {
    localStorage.removeItem('quadra_token');
    localStorage.removeItem('quadra_user');
    setUser(null);
  }, []);

  /** Xác thực lại khi mở app */
  useEffect(() => {
    const token = localStorage.getItem('quadra_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((res) => {
        setUser(res.user);
        localStorage.setItem('quadra_user', JSON.stringify(res.user));
      })
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout]);

  /** Xử lý khi token hết hạn (401 từ interceptor) */
  useEffect(() => {
    const handler = () => setUser(null);
    window.addEventListener('quadra:unauthorized', handler);
    return () => window.removeEventListener('quadra:unauthorized', handler);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      isAdmin: user?.role === 'admin',
      isStaff: user?.role === 'staff',
      setUser,
    }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong AuthProvider');
  return ctx;
};
