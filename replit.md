# SentinelVision — Face Recognition Surveillance System

## Overview
A full-stack AI surveillance dashboard built with React + Vite (frontend) and Express (backend). Originally built on Lovable with Supabase; migrated to Replit with a PostgreSQL database and session-based auth.

## Architecture

### Frontend (Vite + React + TypeScript)
- **Port**: 5000 (proxied from Vite dev server)
- **Framework**: React 18, React Router v6, TanStack Query
- **UI**: Tailwind CSS, shadcn/ui components, Radix UI
- **Auth**: Session-based via `/api/auth` endpoints
- Entry: `src/main.tsx` → `src/App.tsx`

### Backend (Express + TypeScript)
- **Port**: 3000
- **Runtime**: Node.js via `tsx`
- Entry: `server/index.ts`
- Routes:
  - `POST /api/auth/signup` — Register
  - `POST /api/auth/signin` — Login
  - `POST /api/auth/signout` — Logout
  - `GET  /api/auth/me` — Current user
  - `GET/POST/PUT/DELETE /api/persons` — Watchlist CRUD
  - `POST /api/analyze` — AI analysis (streaming SSE via OpenRouter)

### Database (PostgreSQL via Drizzle ORM)
- Schema defined in `shared/schema.ts`
- Tables: `users`, `persons`, `detections`, `ai_analyses`
- Config: `drizzle.config.ts`
- Push schema: `npm run db:push`

## Key Files
- `server/index.ts` — Express app setup with sessions
- `server/routes/auth.ts` — Authentication routes
- `server/routes/persons.ts` — Watchlist CRUD
- `server/routes/analyze.ts` — AI analysis proxy (streaming)
- `shared/schema.ts` — Drizzle schema
- `src/hooks/useAuth.tsx` — Auth context (uses `/api/auth`)
- `src/lib/api.ts` — API client helper
- `src/data/mockData.ts` — Mock cameras, persons, detections
- `vite.config.ts` — Vite config with proxy to port 3000

## Environment Variables
- `DATABASE_URL` — PostgreSQL connection string (auto-set by Replit)
- `SESSION_SECRET` — Session signing secret (optional, has default)
- `OPENROUTER_API_KEY` — For AI analysis feature (optional, set via Secrets)

## Running
```bash
npm run dev        # Starts both server (port 3000) and Vite (port 5000)
npm run db:push    # Push schema changes to database
```

## Features
- Login/signup with session auth
- Live camera grid with YouTube/iframe streams
- Detection overlay with bounding boxes
- AI analysis panel (streaming) — requires OPENROUTER_API_KEY
- Persons watchlist (CRUD, backed by PostgreSQL)
- Tracking panel with map
- Search across mock persons database
