import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('myoffice_token');
    if (!token) {
      setUser(null);
      setMenus([]);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch('/auth/me');
      setUser(data.user);
      setMenus(data.menus || []);
    } catch {
      localStorage.removeItem('myoffice_token');
      setUser(null);
      setMenus([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('myoffice_token', data.token);
    setUser(data.user);
    setMenus(data.menus || []);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('myoffice_token');
    setUser(null);
    setMenus([]);
  };

  return (
    <AuthContext.Provider value={{ user, menus, loading, login, logout, refreshSession: loadSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
