import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import api from '../api/client';
import type { User, Teacher, Student, Parent } from '../types';
import { AuthContext } from './useAuth';

function normalizeUser(raw: Record<string, unknown>): User {
  const profile = raw.profile as Teacher | Student | Parent | undefined;
  return {
    id: raw.id as string,
    email: raw.email as string,
    firstName: raw.firstName as string,
    lastName: raw.lastName as string,
    role: raw.role as User['role'],
    createdAt: raw.createdAt as string | undefined,
    ...(raw.role === 'TEACHER' ? { teacher: profile as Teacher } : {}),
    ...(raw.role === 'STUDENT' ? { student: profile as Student } : {}),
    ...(raw.role === 'PARENT' ? { parent: profile as Parent } : {}),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(() => !!localStorage.getItem('token'));

  const skipNextFetch = useRef(false);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!token) return;

    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/auth/me');
        if (!cancelled) setUser(normalizeUser(res.data.user));
      } catch {
        if (!cancelled) logout();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token, logout]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('user', JSON.stringify(res.data.user));
    skipNextFetch.current = true;
    setToken(res.data.token);
    setUser(normalizeUser(res.data.user));
    setLoading(false);
  }, []);

  const register = useCallback(async (data: { email: string; password: string; firstName: string; lastName: string; role: string }) => {
    const res = await api.post('/auth/register', data);
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('user', JSON.stringify(res.data.user));
    skipNextFetch.current = true;
    setToken(res.data.token);
    setUser(normalizeUser(res.data.user));
    setLoading(false);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
