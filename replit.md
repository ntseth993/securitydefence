# SentinelVision — AI Surveillance Platform

## Overview
SentinelVision is a full-stack AI-powered surveillance management platform. It provides real-time facial recognition, vehicle tracking, license plate analysis, phone tracking, and threat assessment across a multi-camera network.

## Architecture

### Stack
- **Frontend**: React 18 + TypeScript + Vite (port 5000)
- **Backend**: Express.js + TypeScript (port 3000)
- **Database**: PostgreSQL via Drizzle ORM
- **Auth**: Session-based auth with `express-session` + `connect-pg-simple`
- **AI**: OpenRouter API (`google/gemini-2.0-flash-001`) for surveillance analysis

### Project Structure
```
├── src/                  # React frontend
│   ├── App.tsx
│   ├── hooks/useAuth.tsx # Session-based auth context
│   ├── lib/api.ts        # Fetch wrapper for /api routes
│   ├── pages/            # Login, Index, NotFound
│   └── components/       # UI components
├── server/               # Express backend
│   ├── index.ts          # Server entry point
│   ├── db.ts             # Drizzle + pg pool
│   └── routes/
│       ├── auth.ts       # /api/auth (signup, signin, signout, me)
│       ├── persons.ts    # /api/persons (CRUD watchlist)
│       ├── analyze.ts    # /api/analyze (AI analysis via OpenRouter, SSE streaming)
│       └── phonetrack.ts # /api/phone-track — uses awesome-phonenumber for real worldwide carrier/country/region/timezone resolution + curated carrier-prefix DB
├── shared/
│   └── schema.ts         # Drizzle schema (users, persons, detections, ai_analyses)
├── drizzle.config.ts     # Drizzle Kit config
└── vite.config.ts        # Vite config with /api proxy to port 3000
```

### Key Design Decisions
- Vite dev server proxies `/api` requests to the Express server (port 3000)
- All Supabase/Edge Function logic has been ported to Express routes
- Auth uses PostgreSQL-backed sessions (no JWT on the client)
- AI analysis route streams SSE responses from OpenRouter

## Environment Variables
- `DATABASE_URL` — PostgreSQL connection string (auto-provisioned by Replit)
- `SESSION_SECRET` — Secret for signing session cookies (set in Replit Secrets)
- `OPENROUTER_API_KEY` — Required for AI analysis features (set in Replit Secrets)

## Running the Project
```bash
npm run dev       # Starts both Express server and Vite concurrently
npm run db:push   # Push schema changes to the database
npm run build     # Production build
```

## Database Schema
- `users` — Registered operators (email + bcrypt password hash)
- `persons` — Watchlist entries linked to a user
- `detections` — Camera detection events
- `ai_analyses` — AI-generated analysis results for detections
