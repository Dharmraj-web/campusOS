# CampusOS

CampusOS is a full-stack academic operations and campus communication platform built with a **Spring Boot 4.2.0 modular monolith** (`com.campusos`) and a **React 19 + TypeScript + Tailwind CSS v4** frontend.

---

## Architecture Overview

### Backend (`backend/` — Modular Monolith under `com.campusos`)
- **`auth`**: User accounts, roles (`ADMIN`, `FACULTY`, `STUDENT`), `HttpOnly` cookie JWT authentication (`JwtService`, `CookieUtil`, `JwtAuthenticationFilter`), `CustomUserDetailsService`, and admin faculty provisioning (`/api/v1/auth`, `/api/v1/users`).
- **`department`**: Academic department directory seeded via Flyway (`/api/v1/departments`).
- **`resource`**: Academic resource repository (`NOTES`, `PYQ`, `SYLLABUS`, `REFERENCE`) with moderation workflow (`PENDING`, `APPROVED`, `REJECTED`), multi-criteria filtering, and owner/admin deletion (`/api/v1/resources`).
- **`event`**: Campus-wide and department-scoped events, workshops, exam schedules, and official notices (`/api/v1/events`).
- **`common` & `config`**: Global exception handling (`ApiErrorResponse`, `GlobalExceptionHandler`), stateless Spring Security (`SecurityConfig`), health check (`/api/v1/health`), role-aware dashboard metrics (`/api/v1/dashboard`), and default admin seeder (`DataSeeder`).

### Frontend (`frontend/` — React + TypeScript + Vite + Tailwind CSS v4)
- Cookie-authenticated `fetch` client (`src/lib/api.ts`) with Spring Boot validation/error parsing.
- Persistent session context (`src/context/AuthContext.tsx`) and route guards (`ProtectedRoute`, `RoleRoute`).
- Light neutral SaaS workspace (`AppLayout`) with:
  - **Dashboard** (`/dashboard`): Live role-aware KPI cards and quick actions.
  - **Academic Resources** (`/resources`): Browse approved resources with Department/Semester/Type filters, track personal uploads (`My Uploads`), upload materials, and moderate student submissions (`Pending Review`).
  - **Events & Notices** (`/events`): Filterable campus & department announcements with creation modal for Faculty/Admin.
  - **Faculty Management** (`/admin/faculty`): Admin-only directory and faculty account provisioning.

---

## Key Features & RBAC Workflows

| Role | Capabilities |
| :--- | :--- |
| **ADMIN** | All Faculty/Student capabilities, plus viewing `/api/v1/users`, provisioning `FACULTY` accounts (`/admin/faculty`), viewing `Active Faculty` KPI, and deleting any resource or event. |
| **FACULTY** | Auto-approved academic resource uploads, reviewing/approving/rejecting student `PENDING` resources, posting campus/department events & notices, and deleting own uploads/announcements. |
| **STUDENT** | Self-registration with department selection, browsing approved resources, submitting resources (placed in `PENDING` review queue), viewing `My Uploads` status, browsing events/notices, and deleting own uploads. |

### Security Highlights
- **Stateless JWT in `HttpOnly` Cookies**: Tokens are issued in `campusos_token` (`httpOnly: true`, `sameSite: Lax`, configurable `secure` via `COOKIE_SECURE`).
- **Role-Based Method Security**: `@EnableMethodSecurity` with `@PreAuthorize` on admin and faculty moderation/provisioning endpoints.
- **Validation & Safe Errors**: Jakarta Validation (`@Valid`) and `GlobalExceptionHandler` return structured `ApiErrorResponse` JSON without exposing stack traces.

---

## Tech Stack
- **Backend**: Java 21, Spring Boot 4.2.0, Spring Security, Spring Data JPA, Flyway, PostgreSQL 19, JJWT 0.13.0, springdoc-openapi 3.2.1 (`Swagger UI`)
- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7
- **Database**: PostgreSQL 19 with Flyway SQL migrations (`V1`–`V4`)

---

## Local Setup & Running

### 1. Prerequisites
- **Java 21+** (JDK 21+ installed)
- **PostgreSQL 19** running locally on `localhost:5432`
- **Node.js 20+** and `npm`

### 2. Create the PostgreSQL Database
Create the `campusos` database (Flyway runs `V1__init_departments.sql` through `V4__init_events.sql` automatically on startup):
```sql
CREATE DATABASE campusos;
```

### 3. Configure Environment Variables (Optional)
`backend/src/main/resources/application.yml` provides local defaults that can be overridden via environment variables:
- `DB_USERNAME` (default: `postgres`)
- `DB_PASSWORD` (default: local dev password)
- `JWT_SECRET` (Base64-encoded HMAC secret, minimum 32 bytes)
- `JWT_EXPIRATION_MS` (default: `86400000` / 24h)
- `COOKIE_SECURE` (default: `false` for local HTTP; set `true` in HTTPS production)

### 4. Start the Backend
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
- API runs at `http://localhost:8080`
- Swagger UI is available at `http://localhost:8080/swagger-ui.html`
- Default seeded Admin account (`DataSeeder`): `admin@campusos.edu` / `Admin@123`

### 5. Start the Frontend
```powershell
cd frontend
npm install
npm run dev
```
- Vite dev server proxies `/api/*` requests to `http://localhost:8080`.

---

## Verification Commands
- **Backend tests**:
  ```powershell
  cd backend
  .\mvnw.cmd test
  ```
- **Frontend production build**:
  ```powershell
  cd frontend
  npm run build
  ```
