import { Platform } from 'react-native';

function getDefaultApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }
  // Android emulator maps host localhost to 10.0.2.2
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://localhost:5000/api';
}

export const ENV = {
  API_URL: getDefaultApiUrl(),
  APP_ENV: process.env.EXPO_PUBLIC_APP_ENV || 'development',
  DEFAULT_POST_LOGIN_SCREEN:
    process.env.EXPO_PUBLIC_DEFAULT_POST_LOGIN_SCREEN || 'MyAttendance',
};
