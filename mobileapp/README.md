# MyOffice Mobile App

React Native (**Expo**) mobile app for **MyOffice** employees.

## Features
- **Employee Login** connected to `/api/auth/login` with company branding from `/api/app-settings/public`.
- **Default Post-Login Navigation**: Automatically lands on **My Attendance** (`EXPO_PUBLIC_DEFAULT_POST_LOGIN_SCREEN=MyAttendance`).
- **My Attendance**: Live clock, Check-In / Check-Out actions, monthly summary (`Present`, `Late`, `Absent`, `Hours`), and recent history connected to `/api/attendance/*`.
- **Profile**: Employee details, active environment indicator, and Sign Out.

## Environment Configuration
Edit [`.env`](./.env) (or copy from [`.env.example`](./.env.example)):

```env
# Local Android emulator: http://10.0.2.2:5000/api
# Local iOS simulator / Web: http://localhost:5000/api
# Vercel Production: https://your-project-name.vercel.app/api
EXPO_PUBLIC_API_URL=http://localhost:5000/api
EXPO_PUBLIC_APP_ENV=development
EXPO_PUBLIC_DEFAULT_POST_LOGIN_SCREEN=MyAttendance
```

## Run the Mobile App
```bash
cd mobileapp
npm install
npm start
```
Then press `a` (Android), `i` (iOS), `w` (Web), or scan the QR code with **Expo Go**.

> Make sure to re-run `npm run db:init` from the project root so the `attendance` table is created in your MySQL / TiDB database.

npx expo start -c