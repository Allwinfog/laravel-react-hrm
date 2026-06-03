# HRM Platform

A full-featured **Human Resource Management** system built with Laravel 13 + React 18 + Docker. One-command install via `./install.sh`.

---

## Screenshots

| Login | Employee Dashboard |
|---|---|
| ![Login](screenshots/login.png) | ![Dashboard](screenshots/dashboard-employee.png) |

| Admin Dashboard | Attendance (Webcam) |
|---|---|
| ![Admin Dashboard](screenshots/dashboard-admin.png) | ![Attendance](screenshots/attendance.png) |

| Leave Management | Payroll |
|---|---|
| ![Leave](screenshots/leave.png) | ![Payroll](screenshots/payroll.png) |

| Chat | Employee List |
|---|---|
| ![Chat](screenshots/chat.png) | ![Employees](screenshots/employees.png) |

---

## Features

| Module | Description |
|---|---|
| **Attendance** | Check-in/out with live webcam photo capture, break tracking, automatic work-hour calculation |
| **Leave Management** | Request, approve/reject workflow, leave balances per type, document upload |
| **Employee Management** | Full CRUD with departments, designations, profile photos, emergency contacts |
| **Payroll** | Auto payroll generation, salary components (base, HRA, allowances, deductions), PDF salary slips |
| **Real-time Chat** | Direct messages and group channels powered by Pusher WebSockets |
| **Performance Reviews** | Criteria-based star ratings, goal tracking, review history |
| **Dashboards** | Admin dashboard (charts: attendance trend, department headcount) + Employee dashboard |
| **Holidays** | Holiday calendar with working-day calculation |
| **Announcements** | Priority-tagged company announcements |
| **Role-based Access** | admin · hr · manager · employee roles via Spatie Laravel Permission |

---

## Quick Start (Docker)

```bash
git clone <repo-url>
cd hrm-app
./install.sh
```

Then open **http://localhost:8000**

### Demo Credentials

| Role     | Email            | Password |
|----------|------------------|----------|
| Admin    | admin@hrm.com    | password |
| HR       | hr@hrm.com       | password |
| Employee | john@hrm.com     | password |

---

## Manual Setup

```bash
cp .env.example .env
# Fill in PUSHER_* credentials (optional — app works without real-time chat)

docker compose up -d --build
docker compose exec php php artisan key:generate
docker compose exec php php artisan migrate --seed
docker compose exec php php artisan storage:link
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Laravel 13, PHP 8.4 |
| Frontend | React 18, Vite 5, Tailwind CSS 3 |
| Database | MySQL 8.0 (Docker) / SQLite (local dev) |
| Cache / Queue | Redis 7 |
| WebSocket | Pusher + Laravel Echo |
| Auth | Laravel Sanctum (API tokens) |
| Roles | Spatie Laravel Permission |
| Container | Docker Compose — nginx, php-fpm, node, mysql, redis |

---

## Project Structure

```
hrm-app/
├── app/
│   ├── Http/Controllers/Api/     # 9 API controllers
│   ├── Models/                   # 15 Eloquent models
│   └── Events/                   # MessageSent (Pusher broadcast)
├── database/
│   ├── migrations/               # Full schema (20 migrations)
│   └── seeders/                  # Demo data (roles, depts, users, holidays)
├── resources/js/
│   ├── pages/                    # 12 React pages
│   ├── components/               # Layout, AttendanceWidget, etc.
│   ├── store/                    # Zustand auth store (persisted)
│   └── api/                      # Axios instance with Sanctum interceptors
├── docker/
│   ├── nginx/default.conf
│   ├── php/Dockerfile
│   └── mysql/init.sql
├── docker-compose.yml
└── install.sh                    # Interactive one-command installer
```

---

## API Overview

```
POST   /api/login
POST   /api/logout
GET    /api/dashboard/admin
GET    /api/dashboard/employee
POST   /api/attendance/check-in
POST   /api/attendance/check-out
POST   /api/attendance/break/start
POST   /api/attendance/break/end
GET    /api/employees
POST   /api/employees
GET    /api/leaves
POST   /api/leaves
PATCH  /api/leaves/{id}/approve
PATCH  /api/leaves/{id}/reject
GET    /api/payroll
POST   /api/payroll/generate
GET    /api/chat/rooms
POST   /api/chat/rooms/{id}/messages
...    (63 routes total — see php artisan route:list)
```

---

## Development

```bash
# Run all containers
docker compose up

# Vite dev server (HMR on port 5173)
docker compose logs -f node

# Re-seed demo data
docker compose exec php php artisan migrate:fresh --seed

# Queue worker (already runs as a container)
docker compose exec queue php artisan queue:work

# Tinker
docker compose exec php php artisan tinker
```

---

## Environment Variables

Key variables to configure in `.env`:

| Variable | Description |
|---|---|
| `PUSHER_APP_ID` | Pusher app ID (for real-time chat) |
| `PUSHER_APP_KEY` | Pusher key |
| `PUSHER_APP_SECRET` | Pusher secret |
| `DB_PASSWORD` | MySQL root password |
| `APP_URL` | Public URL (default: http://localhost:8000) |

---

## License

MIT
