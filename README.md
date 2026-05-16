# Campus Notification Platform

A full-stack campus notification system with real-time updates for placements, events, and results.

## Repository Structure

```
├── logging_middleware/           # Reusable structured logging package
├── notification_system_design.md # System design (Stages 1–6)
├── notification_app_be/          # Backend REST API (Express + TypeScript)
├── notification_app_fe/          # Frontend (Next.js + MUI + TypeScript)
└── vehicle_maintenance_scheduler/ # Vehicle scheduling API (Backend track)
```

## Quick Start

### 1. Configure credentials

Copy `.env.example` to `.env` in `notification_app_be/` and fill in your credentials:

```bash
cp notification_app_be/.env.example notification_app_be/.env
```

### 2. Install & run the backend

```bash
cd notification_app_be
npm install
npm run dev          # starts on http://localhost:4000
```

### 3. Install & run the frontend

```bash
cd notification_app_fe
npm install
npm run dev          # starts on http://localhost:3000
```

### 4. Run the priority inbox script (Stage 6)

```bash
cd notification_app_be
CLIENT_ID=xxx CLIENT_SECRET=xxx EMAIL=xxx ROLL_NO=xxx ACCESS_CODE=xxx NAME=xxx \
npx ts-node src/scripts/priorityInbox.ts
```

## API Endpoints

| Method | Path                               | Description                     |
|--------|------------------------------------|---------------------------------|
| GET    | /api/notifications                 | List all notifications (paginated) |
| GET    | /api/notifications/priority        | Top-n priority notifications    |
| GET    | /api/notifications/:id             | Single notification             |
| PATCH  | /api/notifications/:id/read        | Mark as read                    |
| POST   | /api/notifications/read-all        | Mark all as read                |
| GET    | /api/notifications/unread-count    | Unread count                    |
| GET    | /api/notifications/stream          | SSE real-time stream            |
| GET    | /health                            | Health check                    |
