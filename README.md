# MyOffice

Role-based Employee & Office Management System built with **React (Vite)**, **Node.js (Express)**, and **MySQL / TiDB Cloud**, ready for deployment on **Vercel**.

## Default Login (after running `npm run db:init`)
- **Email:** `admin@myoffice.com`
- **Password:** `Admin@123`

## Local Setup

1. **Install backend dependencies**
   ```bash
   npm install
   ```

2. **Install frontend dependencies**
   ```bash
   npm --prefix client install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your MySQL or TiDB Cloud credentials:
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=myoffice
   DB_SSL=false
   PORT=5000
   JWT_SECRET=your_random_secret_key
   ```
   > For **TiDB Cloud Serverless**, set `DB_PORT=4000` and `DB_SSL=true`.

4. **Initialize database & seed default data**
   Creates all tables, menus, roles (`Admin`, `HR Manager`, `Employee`), default admin user, all **14 default Master Data** categories with values, app settings, and sample holidays/events:
   ```bash
   npm run db:init
   ```

5. **Run in development**
   - Backend API (port 5000): `npm run dev`
   - Frontend React app (port 5173): `npm run dev:client`

## Deploy to Vercel + TiDB Cloud

1. Create a database cluster on [TiDB Cloud](https://tidbcloud.com/) and note the host, port (`4000`), user, password, and database name.
2. Run `npm run db:init` locally pointing your `.env` to TiDB Cloud to create the schema and seed initial data.
3. Push this repository to GitHub and import it into **Vercel**.
4. In Vercel **Project Settings → Environment Variables**, add:
   - `DB_HOST`
   - `DB_PORT` (`4000`)
   - `DB_USER`
   - `DB_PASSWORD`
   - `DB_NAME`
   - `DB_SSL` (`true`)
   - `JWT_SECRET`
5. Deploy! Vercel automatically builds `client/dist` and serves `/api/*` via `api/index.js` using `vercel.json`.

> **Note:** Uploaded company logos and employee photos are validated (JPG/PNG/WebP, max 5 MB) and stored in MySQL/TiDB as base64 data URLs so uploads work seamlessly on Vercel's serverless filesystem.
