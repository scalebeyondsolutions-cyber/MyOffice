import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    company_name: 'MyOffice',
    description: '',
    logo: null,
  });

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiFetch('/app-settings/public');
      if (data && data.company_name) {
        setSettings(data);
        document.title = data.company_name;
      }
    } catch {
      // Keep default branding if API isn't ready yet
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, setSettings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
