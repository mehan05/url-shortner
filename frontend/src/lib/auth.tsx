'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { api, User } from './api';

const TOKEN_KEY = 'url_shortener_jwt';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  ready: boolean;
  setSession: (user: User, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const setSession = useCallback((nextUser: User, nextToken: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, nextToken);
    } catch {
      // Ignore storage errors
    }
    setUser(nextUser);
    setToken(nextToken);
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
    setUser(null);
    setToken(null);
  }, []);

  useEffect(() => {
    let active = true;
    let savedToken: string | null = null;
    try {
      savedToken = localStorage.getItem(TOKEN_KEY);
    } catch {
      savedToken = null;
    }

    if (!savedToken) {
      setReady(true);
      return;
    }

    api
      .me(savedToken)
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setToken(savedToken);
      })
      .catch(() => {
        if (!active) return;
        try {
          localStorage.removeItem(TOKEN_KEY);
        } catch {
          // Ignore
        }
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, ready, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
