import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [appSettings, setAppSettings] = useState({ company_name: 'MyOffice', logo: null });
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    const token = localStorage.getItem('myoffice_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setCompany(data.company);
      setAppSettings(data.appSettings || { company_name: 'MyOffice', logo: null });
      setPages(data.pages || []);
    } catch {
      localStorage.removeItem('myoffice_token');
      setUser(null);
      setCompany(null);
      setPages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const login = async (username, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    localStorage.setItem('myoffice_token', data.token);
    setUser(data.user);
    setCompany(data.company);
    setAppSettings(data.appSettings || { company_name: 'MyOffice', logo: null });
    setPages(data.pages || []);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('myoffice_token');
    setUser(null);
    setCompany(null);
    setAppSettings({ company_name: 'MyOffice', logo: null });
    setPages([]);
  };

  const refreshSettings = (nextSettings) => {
    setAppSettings((prev) => ({ ...prev, ...nextSettings }));
  };

  const updateUserProfile = (patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        appSettings,
        pages,
        loading,
        login,
        logout,
        loadSession,
        refreshSettings,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
