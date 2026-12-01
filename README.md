# JobTrack

A full-stack SaaS job application tracker built with **React**, **Vite**, **Tailwind CSS**, **Node.js**, **Express**, and **PostgreSQL (Neon)**. JobTrack enables users to securely manage their job search pipeline with real-time statistics, search, filtering, and strict per-user data isolation.

---

## Project Overview

JobTrack replaces scattered spreadsheets with a dedicated career pipeline workspace. Users register with an email and password, sign in via JWT authentication, and track every application across its lifecycle (`Applied`, `Interview`, `Offer`, `Rejected`) backed by persistent Neon PostgreSQL storage.

---

## Features

- **Authentication & Session Security**: User registration, login, persistent session restoration (`/api/auth/me`), and logout using `bcrypt` password hashing (12 salt rounds) and signed JWT bearer tokens.
- **Strict User Isolation**: Every application query, update, and deletion is scoped to the authenticated user's `user_id` (`WHERE user_id = $1`). Users cannot read, modify, or delete another user's records.
- **Real-Time Dashboard Metrics**: Live PostgreSQL aggregation for Total Applications, Interviews, Offers, Rejections, and a Pipeline Breakdown bar.
- **Full CRUD Management**: Create, view, edit, and delete job applications with Company Name, Job Role, Location, Salary, Application Date, and Job Status.
- **Search, Filter & Sort**: Case-insensitive search across company, role, and location (`ILIKE`), segmented status filtering (`All`, `Applied`, `Interview`, `Offer`, `Rejected`), and multi-column sorting.
- **Responsive SaaS UI**: Linear/Stripe-inspired interface featuring a fixed desktop sidebar (`Dashboard`, `My Applications`, `Logout`), mobile slide-over drawer, desktop table + mobile card layout, modal forms, and inline validation/error feedback.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Lucide Icons |
| **Backend** | Node.js (v22), Express 4, Helmet, CORS, dotenv |
| **Database** | PostgreSQL (hosted on [Neon](https://neon.tech)), `pg` connection pool |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcrypt` password hashing |
| **Testing** | Node.js built-in test runner (`node --test`), `pg-mem` |

---

## Architecture

```text
JobTrack/
├── .env.example                 # Combined reference template
├── .gitignore                   # Excludes .env files, node_modules, and build artifacts
├── README.md
├── backend/
│   ├── .env.example             # Backend environment template
│   ├── package.json
│   ├── src/
│   │   ├── app.js               # Express app, Helmet, CORS, routes, error middleware
│   │   ├── server.js            # Startup entrypoint (validates JWT secret & inits DB)
│   │   ├── config/db.js         # Neon PostgreSQL pool with SSL configuration
│   │   ├── db/
│   │   │   ├── schema.sql       # Relational schema and indexes
│   │   │   └── init.js          # Programmatic schema initializer
│   │   ├── middleware/
│   │   │   ├── auth.js          # Bearer JWT verification + DB user check
│   │   │   └── errorHandler.js  # 404 & centralized PostgreSQL/API error mapping
│   │   ├── routes/
│   │   │   ├── auth.js          # /api/auth/* endpoints
│   │   │   └── applications.js  # /api/applications/* endpoints
│   │   └── utils/validation.js  # Input & UUID validation helpers
│   └── tests/api.test.js        # API integration test suite
└── frontend/
    ├── .env.example             # Frontend environment template
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js           # Dev proxy (/api -> http://localhost:5000)
    └── src/
        ├── App.jsx              # Client-side routes & ProtectedRoute guard
        ├── api/client.js        # Fetch wrapper with JWT headers & 401 handling
        ├── context/AuthContext.jsx
        ├── components/          # Sidebar, Navbar, StatsCards, SearchFilterBar, Table, Modals
        └── pages/               # LoginPage, RegisterPage, DashboardPage
```

**Request Flow:**
1. The React SPA stores the JWT in `localStorage` and sends `Authorization: Bearer <token>` on authenticated API requests.
2. Express validates the CORS origin, verifies the JWT in `authenticate`, loads `req.user` from PostgreSQL, and executes parameterized SQL queries via `pg`.
3. Dashboard KPIs (`/api/applications/stats`) and filtered listings (`/api/applications`) are computed directly in PostgreSQL.

---

## Database Schema

Defined in [`backend/src/db/schema.sql`](backend/src/db/schema.sql) and automatically applied when the backend starts (or manually via `npm run db:init`):

### `users`
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `name` | `VARCHAR(100)` | `NOT NULL` |
| `email` | `VARCHAR(255)` | `NOT NULL UNIQUE` |
| `password_hash` | `TEXT` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `job_applications`
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` |
| `company_name` | `VARCHAR(150)` | `NOT NULL` |
| `job_role` | `VARCHAR(150)` | `NOT NULL` |
| `location` | `VARCHAR(150)` | `NOT NULL` |
| `salary` | `VARCHAR(100)` | `DEFAULT ''` |
| `application_date` | `DATE` | `NOT NULL` |
| `job_status` | `VARCHAR(30)` | `NOT NULL CHECK (job_status IN ('Applied', 'Interview', 'Offer', 'Rejected'))` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

**Indexes:** `idx_users_email` on `LOWER(email)`, `idx_job_applications_user_id`, `idx_job_applications_user_status`, and `idx_job_applications_user_date`.

---

## API Endpoints

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | No | Service health check |
| `POST` | `/api/auth/register` | No | Register user, hash password, return JWT + user |
| `POST` | `/api/auth/login` | No | Verify credentials, return JWT + user |
| `POST` | `/api/auth/logout` | No | Stateless sign-out confirmation |
| `GET` | `/api/auth/me` | Yes | Return authenticated user profile |
| `GET` | `/api/applications/stats` | Yes | Per-user counts (`total`, `applied`, `interviews`, `offers`, `rejections`) |
| `GET` | `/api/applications` | Yes | List user applications (`search`, `status`, `sortBy`, `sortOrder`) |
| `GET` | `/api/applications/:id` | Yes | Fetch a single application owned by current user |
| `POST` | `/api/applications` | Yes | Create a new job application |
| `PUT` | `/api/applications/:id` | Yes | Update an existing user-owned job application |
| `DELETE` | `/api/applications/:id` | Yes | Delete a user-owned job application |

---

## Local Installation Instructions

### Prerequisites
- **Node.js** 18+ (verified on v22)
- **npm** 9+
- A [Neon](https://neon.tech) PostgreSQL database

### 1. Clone the Repository
```bash
git clone https://github.com/<your-username>/JobTrack.git
cd JobTrack
```

### 2. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Configure Environment Variables
See [Environment Variable Instructions](#environment-variable-instructions) below.

### 4. Initialize the Database (Optional)
The backend automatically initializes tables on startup, or you can run it manually:
```bash
cd backend
npm run db:init
```

### 5. Run Backend and Frontend Separately

**Terminal 1 — Backend (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

### 6. Run Tests & Production Build
```bash
# Backend integration tests
cd backend && npm test

# Frontend production build
cd ../frontend && npm run build
```

---

## Environment Variable Instructions

Never commit `.env` files. Copy the provided `.env.example` templates and replace placeholder values with your own configuration.

### Backend (`backend/.env` from `backend/.env.example`)
| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | HTTP port for Express (default: `5000`) |
| `NODE_ENV` | No | `development` or `production` |
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string (`postgresql://USER:PASSWORD@HOST.neon.tech/DB?sslmode=require`) |
| `DB_SSL` | No | Optional override (`true` / `false`); auto-enabled for `neon.tech` or `sslmode=require` |
| `JWT_SECRET` | Yes | Secret used to sign JWTs (minimum 16 chars; 32+ random characters recommended) |
| `JWT_EXPIRES_IN` | No | Token lifetime (default: `7d`) |
| `FRONTEND_URL` | Yes | Exact allowed CORS origin(s), comma-separated (e.g., `http://localhost:5173`) |

### Frontend (`frontend/.env` from `frontend/.env.example`)
| Variable | Required | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | No | Backend API base URL (e.g., `http://localhost:5000/api`); development falls back to `/api` for Vite proxy, production defaults to the JobTrack Render API |

---

## Deployment Instructions

### 1. Database (Neon PostgreSQL)
1. Create a production project/branch in [Neon](https://neon.tech).
2. Copy the pooled or direct PostgreSQL connection string (`?sslmode=require`).

### 2. Backend (Render, Railway, Fly.io, or VPS)
1. Set the root directory to `backend`.
2. Build command: `npm install`
3. Start command: `npm start`
4. Configure environment variables (`DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production`, `FRONTEND_URL=https://jobtrack-frontend-9l24.vercel.app`). Add `http://localhost:5173` comma-separated only if you also need local frontends to call the deployed backend.
5. On first boot, `server.js` automatically runs `initDatabase()` to ensure `users` and `job_applications` tables exist, and exposes `/api/health` for health checks.

### 3. Frontend (Vercel, Netlify, or Cloudflare Pages)
1. Set the root directory to `frontend`.
2. Build command: `npm run build`
3. Output directory: `dist`
4. Set environment variable `VITE_API_URL=https://jobtrack-te1f.onrender.com/api`.
5. The included `vercel.json` rewrites SPA routes such as `/login`, `/register`, and `/dashboard` to `index.html`.
