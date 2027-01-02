# MyOffice Mobile App

React Native (Expo) mobile application connected to the **same MyOffice Node.js API & TiDB/MySQL database**.

## Setup

1. Install dependencies:
   ```bash
   cd mobileapp
   npm install
   ```

2. Configure environment variables in `mobileapp/.env` (copy from `.env.example` if needed):
   ```env
   EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:5000/api
   EXPO_PUBLIC_APP_NAME=MyOffice Mobile
   ```
   - For **Expo Go on a phone**, use your computer's local Wi-Fi IP (e.g. `http://192.168.1.5:5000/api`).
   - For **production**, use your deployed Vercel URL (e.g. `https://<your-project>.vercel.app/api`).

3. Start the app:
   ```bash
   npx expo start
   ```
