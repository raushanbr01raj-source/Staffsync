<div align="center">

# StaffSync — Modern HRMS (MERN Stack)

**StaffSync** is a full-stack **Human Resource Management System** built with the **MERN Stack** (MongoDB, Express.js, React, Node.js) with dedicated client and server architecture.

[![Live Demo](https://img.shields.io/badge/Live_Demo-staffsync--sage.vercel.app-f59e0b?style=for-the-badge&logo=vercel&logoColor=white)](https://staffsync-sage.vercel.app)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

</div>

---

## Architecture
- **`client/`** — React frontend application deployed on Vercel.
- **`server/`** — Node.js & Express REST API with MongoDB integration and seed script (`render.yaml` included for Render deployment).

## Project Structure

```text
Staffsync/
├── client/          # React frontend
├── server/          # Express + MongoDB backend API
├── package.json     # Root monorepo helper scripts
└── render.yaml      # Backend deployment configuration
```

## Run Locally

```bash
git clone https://github.com/raushanbr01raj-source/Staffsync.git
cd Staffsync

# Install dependencies for root, server, and client
npm run install:all

# Optional: seed initial data
npm run seed

# Start backend server
npm run dev:server

# Start frontend client (in a new terminal)
npm run dev:client
```

### Root Scripts

| Command | Description |
| --- | --- |
| `npm run install:all` | Install dependencies for root, server, and client |
| `npm run dev:server` | Run backend in development mode |
| `npm run dev:client` | Run React frontend in development mode |
| `npm run start:server` | Start backend in production mode |
| `npm run build` | Build frontend client for production |
| `npm run seed` | Seed database with initial data |

---

## Author
**Raushan Raj** — [@raushanbr01raj-source](https://github.com/raushanbr01raj-source)
