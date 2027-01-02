# MyOffice

Multi-tenant Organization & Company Management System built with **React.js (Vite)**, **Node.js (Express)**, **MySQL / TiDB Cloud**, deployed on **Vercel**, with an accompanying **Expo React Native Mobile App** inside `mobileapp/` sharing the same API and database.

## Key Features
- **Strict Multi-Tenant Isolation**: Organizations → Companies → Users. Every company-scoped query filters strictly by `company_id` from the verified JWT token.
- **License Validity Enforcement**: Expired or not-yet-active company licenses block login automatically.
- **Role-Based Access Control (RBAC)**:
  - **Superadmin** sees only: `Organization`, `Company`, `Modules`.
  - Adding a company automatically provisions login `admin.{company_code}` (password `admin@123`), creates the `Administrator` role, assigns all pages from selected company modules, seeds default Master Data categories, and initializes App Settings.
- **Full Sidebar Menu Hierarchy**: All 11 main menus and 65+ sub-menu pages seeded in the DB (`System settings`, `HR & Payroll`, `Task`, `Telecalling & Follow Up`, `Lead Management`, `CRM`, `Attendance`, `Sales`, `Accounts`, `Employee Portal`, `Mobile App`).
- **Sidebar & Navbar**: Sidebar defaults to minimized state with expand/collapse toggle and accordion sub-menus. Navbar displays round 20×20 company logo + company name (from App Settings) and right-side username, round 20×20 profile avatar, notification, settings, home, and logout icons.

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   Copy `.env.example` to `.env` and set your MySQL or TiDB Cloud credentials:
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=smarterp
   DB_SSL=false
   JWT_SECRET=change-this-secret
   ```
   For **TiDB Cloud Serverless**, set `DB_PORT=4000` and `DB_SSL=true`.

3. **Initialize Database & Seed Default Data**
   ```bash
   npm run db:init
   ```
   Default Superadmin login: **`superadmin`** / **`admin@123`**

4. **Run Backend + Frontend**
   ```bash
   npm run dev:all
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

## Vercel Deployment
1. Push repository to GitHub and import into **Vercel**.
2. Set environment variables (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `JWT_SECRET`).
3. `vercel.json` automatically builds the React app (`dist/`) and routes `/api/*` to the serverless Express handler (`api/index.js`).

## Mobile App
See [mobileapp/README.md](./mobileapp/README.md).
