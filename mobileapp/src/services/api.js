import AsyncStorage from '@react-native-async-storage/async-storage';
import { ENV } from '../config/env';

export const TOKEN_KEY = 'myoffice_mobile_token';

export async function apiFetch(endpoint, options = {}) {
  const token = await AsyncStorage.getItem(TOKEN_KEY);

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${ENV.API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !endpoint.startsWith('/auth/login')) {
      await AsyncStorage.removeItem(TOKEN_KEY);
    }
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }

  return data;
}
