<p align="center">
  <img src="https://img.shields.io/badge/🛡️_Adhikara_RBAC-Enterprise_Access_Control-6366f1?style=for-the-badge&labelColor=1a1a2e" alt="Adhikara" />
</p>

<h1 align="center">Adhikara</h1>

<p align="center">
  <strong>Enterprise-grade, multi-tenant Role-Based Access Control system with fine-grained permissions and comprehensive audit logging.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/JWT-Auth-000000?style=flat-square&logo=jsonwebtokens" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" />
</p>

---

## ✨ Why Adhikara?

This isn't just another CRUD app. Adhikara demonstrates **enterprise-level security modeling** — the kind of architecture that powers real-world platforms like AWS IAM, GitHub Organizations, and Stripe Permissions.

### 🏆 What Makes It Stand Out

| Feature | Description |
|---------|-------------|
| **Multi-Tenant Architecture** | Complete tenant isolation with per-org roles, users, and audit trails |
| **Hierarchical RBAC** | Roles inherit permissions from parent roles via recursive CTE resolution |
| **Fine-Grained Permissions** | Resource-level `resource:action` controls (e.g., `users:delete`) |
| **Immutable Audit Trail** | SOC2-ready logging with actor, IP, before/after diffs, and timestamps |
| **JWT + Refresh Token Rotation** | Production auth with session tracking and forced logout capability |
| **Permission Caching** | In-memory TTL cache with smart invalidation for sub-5ms authorization |
| **Interactive Permission Matrix** | Visual role × permission grid with real-time toggle support |
| **Role Hierarchy Visualizer** | Tree diagram showing inheritance chains |
| **Production Deploy Ready** | Docker Compose, Railway, Render, and Vercel configs included |

---

## 🖥️ Tech Stack

```
Backend:  Node.js 20 · Express 4 · PostgreSQL 16 · JWT · bcryptjs · Joi · Winston
Frontend: React 18 · Vite · Zustand · React Router v6 · Recharts · Lucide Icons
DevOps:   Docker Compose · Railway · Render · Vercel · Nginx
```

---

## 📁 Architecture

```
adhikara/
├── server/                       # Node.js + Express API
│   ├── src/
│   │   ├── config/               # DB, env, CORS config
│   │   ├── db/                   # Migrations + seed data
│   │   ├── middleware/           # Auth, RBAC, audit, rate-limit
│   │   ├── modules/              # Feature modules
│   │   │   ├── auth/             # Register, login, JWT refresh
│   │   │   ├── users/            # User CRUD + role assignment
│   │   │   ├── roles/            # Role CRUD + hierarchy
│   │   │   ├── permissions/      # Permission matrix
│   │   │   ├── tenants/          # Tenant management
│   │   │   ├── audit/            # Audit log viewer + export
│   │   │   └── dashboard/        # Analytics + stats
│   │   └── utils/                # JWT, cache, logger, errors
│   └── Dockerfile
├── client/                       # React + Vite SPA
│   ├── src/
│   │   ├── api/                  # Axios API layer
│   │   ├── components/           # Reusable UI components
│   │   ├── hooks/                # useAuth, usePermission
│   │   ├── pages/                # Dashboard, Users, Roles, etc.
│   │   └── stores/               # Zustand state management
│   └── Dockerfile
├── docker-compose.yml
├── render.yaml                   # Render deploy blueprint
├── vercel.json                   # Vercel frontend config
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose (for PostgreSQL)

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/adhikara.git
cd adhikara
npm install
```

### 2. Start PostgreSQL

```bash
docker-compose up -d db
```

### 3. Configure Environment

```bash
cp server/.env.example server/.env
# Edit server/.env with your settings (defaults work for Docker)
```

### 4. Setup Database & Seed Data

```bash
npm run db:setup
```

### 5. Start Development Servers

```bash
npm run dev
```

- 🌐 Frontend: http://localhost:5173
- 🔧 API: http://localhost:3001
- 🗄️ pgAdmin: http://localhost:5050

---

## 🔐 Demo Accounts

| Email | Password | Role | Tenant |
|-------|----------|------|--------|
| `superadmin@acme.adhikara.dev` | `Adhikara@2025` | Super Admin | Acme Corp |
| `admin@acme.adhikara.dev` | `Adhikara@2025` | Admin | Acme Corp |
| `manager@acme.adhikara.dev` | `Adhikara@2025` | Manager | Acme Corp |
| `auditor@acme.adhikara.dev` | `Adhikara@2025` | Auditor | Acme Corp |
| `viewer@acme.adhikara.dev` | `Adhikara@2025` | Viewer | Acme Corp |
| `admin@techstart.adhikara.dev` | `Adhikara@2025` | Admin | TechStart |
| `developer@techstart.adhikara.dev` | `Adhikara@2025` | Member | TechStart |

**Tenant slug for login:** `acme` or `techstart`

---

## 📊 Database Schema

```mermaid
erDiagram
    TENANTS ||--o{ USERS : has
    TENANTS ||--o{ ROLES : has
    USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : contains
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : included_in
    ROLES ||--o| ROLES : inherits_from
    USERS ||--o{ AUDIT_LOGS : generates
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ REFRESH_TOKENS : owns
```

---

## 🛡️ Security Features

- ✅ **bcrypt** password hashing (12 rounds)
- ✅ **JWT** access tokens (15 min) + refresh tokens (7 days)
- ✅ **Refresh token rotation** with revocation
- ✅ **Account lockout** after 5 failed login attempts
- ✅ **Rate limiting** (100 req/15min general, 5 req/15min auth)
- ✅ **Helmet** security headers
- ✅ **CORS** configuration
- ✅ **Input validation** (Joi) on every endpoint
- ✅ **Parameterized queries** (SQL injection prevention)
- ✅ **Tenant isolation** (data never leaks between orgs)
- ✅ **Audit logging** of all mutations

---

## 🚢 Deployment

### Docker Compose (Full Stack)
```bash
docker-compose up -d
```

### Railway
1. Connect your GitHub repo to Railway
2. Add a PostgreSQL service
3. Deploy the `server/` directory with `railway.json`

### Render
1. Create a new Blueprint from `render.yaml`
2. Connect your GitHub repo
3. Deploy automatically

### Vercel (Frontend Only)
```bash
cd client && npx vercel
```
Configure API proxy URL in `vercel.json`

---

## 📋 API Documentation

All endpoints are prefixed with `/api/v1/`.

| Module | Endpoints | Auth Required |
|--------|-----------|---------------|
| Auth | `POST /auth/register, /login, /refresh, /logout`, `GET /auth/me` | Public (except /me, /logout) |
| Users | Full CRUD + role assignment + session management | `users:*` |
| Roles | Full CRUD + permission management + hierarchy | `roles:*` |
| Permissions | List + matrix view | `permissions:read` |
| Audit | List + detail + export (CSV/JSON) | `audit:*` |
| Dashboard | Stats + activity + trends | `dashboard:read` |
| Tenants | View + update tenant settings | `tenants:*` |

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Built with ❤️ for the developer community<br/>
  <strong>⭐ Star this repo if you find it useful!</strong>
</p>
