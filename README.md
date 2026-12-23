# StaffSync — Modern Human Resource Management Solution

**StaffSync** is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application that streamlines and automates core HR operations across an organization with distinct role-based access for **HR Admins**, **Managers**, and **Employees**.

---

## Features

### Role-Based Access Control (RBAC)
- **HR Admin (`hr`)** — Manage employee records (create, edit, deactivate, assign roles/managers), approve/reject any leave request, monitor org-wide attendance, post/pin/delete announcements, and manage training programs.
- **Manager (`manager`)** — Oversee team leave requests with approval/rejection comments, view team attendance logs, create and manage training & development programs, and track participant progress.
- **Employee (`employee`)** — Check in/out for daily attendance, apply for leaves and track balances, maintain personal records & emergency contacts, enroll in training programs, and stay updated with company announcements.

### Core Modules
- **Authentication & Security** — JWT authentication, bcrypt password hashing, protected API routes, and password change flow.
- **Role-Specific Dashboard** — KPI summary cards, 7-day attendance trend chart (Recharts), quick check-in/check-out widget, recent announcements, and pending approvals.
- **Employee Directory** — Searchable & filterable workforce directory by department and role.
- **Leave Management** — Annual, sick, casual, and unpaid leave requests with automatic balance validation and deduction upon approval.
- **Attendance Tracker** — One-click check-in / check-out, automatic late detection (after 9:30 AM), work-hour calculation, and monthly summaries.
- **Training & Development** — Program catalog, capacity tracking, self-enrollment, and manager progress tracking.
- **Company Announcements** — Category filters (`general`, `policy`, `event`, `urgent`), audience targeting, and pinned notices.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide Icons, Recharts |
| **Backend** | Node.js, Express.js, JWT, bcryptjs, Morgan, CORS |
| **Database** | MongoDB with Mongoose ODM |

---

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas))

### 1. Clone the repository
```bash
git clone https://github.com/raushanbr01raj-source/StaffSync.git
cd StaffSync
```

### 2. Install dependencies
```bash
npm run install:all
```

### 3. Configure environment variables
Copy the example `.env` files and update them as needed:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/staffsync
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 4. Seed demo data
```bash
npm run seed
```

### 5. Run the application
Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend App (http://localhost:5173)
npm run dev:client
```

---

## Demo Accounts

All seeded demo accounts use the password: `password123`

| Role | Email | Password |
|------|-------|----------|
| **HR Admin** | `hr@staffsync.com` | `password123` |
| **Manager** | `manager@staffsync.com` | `password123` |
| **Employee** | `employee@staffsync.com` | `password123` |

---

## API Overview

| Prefix | Description |
|--------|-------------|
| `POST /api/auth/register` | Register a new employee account |
| `POST /api/auth/login` | Authenticate user and receive JWT |
| `GET /api/auth/me` | Fetch current authenticated user |
| `PUT /api/auth/change-password` | Change password |
| `GET /api/dashboard/stats` | Role-scoped dashboard analytics |
| `GET/POST/PUT/DELETE /api/employees` | Employee directory & CRUD |
| `GET/POST/PATCH/DELETE /api/leaves` | Leave requests & approvals |
| `GET/POST /api/attendance` | Check-in, check-out, logs & summary |
| `GET/POST/PUT/PATCH/DELETE /api/announcements` | Company announcements |
| `GET/POST/PUT/DELETE /api/trainings` | Training programs & enrollment |

---

## Project Structure

```text
StaffSync/
├── client/                 # React + Vite + Tailwind frontend
│   └── src/
│       ├── api/            # Axios client & auth interceptors
│       ├── components/     # Layout, Modal, Avatar, Badge
│       ├── context/        # AuthContext
│       └── pages/          # Login, Dashboard, Employees, Leaves, Attendance, Trainings, Announcements, Profile
├── server/                 # Node.js + Express + MongoDB backend
│   └── src/
│       ├── config/         # MongoDB connection
│       ├── middleware/     # JWT auth & role authorization
│       ├── models/         # Mongoose schemas
│       ├── routes/         # REST API route handlers
│       ├── index.js        # Express entry point
│       └── seed.js         # Demo database seeder
└── package.json            # Root convenience scripts
```

---

## License

MIT License
