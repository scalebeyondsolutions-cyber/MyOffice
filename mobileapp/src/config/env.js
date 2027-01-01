const PRODUCTION_API_URL = 'https://myoffice-delta.vercel.app/api';

function getDefaultApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }
  return PRODUCTION_API_URL;
}

export const ENV = {
  API_URL: getDefaultApiUrl(),
  APP_ENV: process.env.EXPO_PUBLIC_APP_ENV || 'production',
  DEFAULT_POST_LOGIN_SCREEN:
    process.env.EXPO_PUBLIC_DEFAULT_POST_LOGIN_SCREEN || 'Menu',
};
