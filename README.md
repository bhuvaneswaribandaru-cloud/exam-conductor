# AI Exam Conductor

An AI-powered adaptive examination platform built with React, TypeScript, Supabase, and the Anthropic Claude API. Students take topic-based multiple-choice exams; administrators manage the question bank, import questions from Excel, and view analytics dashboards.

## Features

- **AI-powered feedback** — Claude analyses answers and provides personalised explanations after each exam
- **Adaptive exam engine** — questions selected by topic and difficulty level
- **Role-based access** — separate student and administrator portals with JWT-backed RLS
- **Question bank management** — CRUD, difficulty tagging, subtopic organisation
- **Excel import** — bulk upload questions from `.xlsx` / `.csv` files
- **Analytics dashboard** — attempt history, per-topic performance, pass/fail trends
- **Session tracking** — active session management with automatic expiry
- **Responsive UI** — mobile-first sidebar layout, dark/light theming

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript 6 (strict), Vite 8 |
| Styling | Tailwind CSS v4, Framer Motion |
| State / Data | TanStack Query v5, React Hook Form v7 + Zod v4 |
| Backend | Supabase (PostgreSQL + Auth + RLS) |
| AI | Anthropic Claude (`claude-sonnet-4-6`) |
| Routing | React Router v7 |
| Excel | SheetJS (xlsx) |

## Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project
- An [Anthropic](https://console.anthropic.com) API key

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example file and fill in your credentials:

```bash
cp .env.example .env.local
```

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous/public key |
| `VITE_ANTHROPIC_API_KEY` | Anthropic API key |
| `VITE_ADMIN_SECRET` | Secret key required to register admin accounts |

> **Security note:** Never commit `.env.local` or any file containing real API keys. The `.gitignore` excludes all `.env*` files.

### 3. Apply database migrations

Run the SQL files in order in your Supabase SQL Editor:

```
src/supabase/migrations/001_schema.sql
src/supabase/migrations/002_rls.sql
src/supabase/migrations/003_seed_data.sql
src/supabase/migrations/004_fixes.sql
src/supabase/migrations/005_permissions.sql
```

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with HMR |
| `npm run build` | Type-check and produce production bundle |
| `npm run typecheck` | Run TypeScript compiler (no emit) |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build locally |

## Project Structure

```
src/
  assets/          Static assets
  components/ui/   Reusable UI primitives (Button, Card, Input, …)
  constants/       Route definitions, app config
  contexts/        AuthContext (React context + provider)
  features/
    admin/         Admin pages (Questions, Topics, Analytics, …)
    ai/            AI service types and prompts
    auth/          Login/signup forms, hooks, validation
    user/          Student-facing pages
  hooks/           Shared hooks (useToast, …)
  layouts/         Authenticated and Admin layout shells
  pages/           Top-level route pages
  services/        Data access services (analytics, ai, excel)
  supabase/        Client, generated types, SQL migrations
  types/           Global TypeScript types
  utils/           Helpers (cn, errorFormatter, validators, …)
```

## Database Schema

The application uses 8 tables with Row Level Security enabled on all of them:

- **profiles** — extends `auth.users`; role field gates admin access
- **topics** / **subtopics** — exam category hierarchy
- **questions** / **question_options** — the question bank
- **exam_attempts** / **attempt_answers** — student attempt history
- **learning_resources** — reference materials linked to topics
- **user_sessions** — active session tracking
- **topic_scores** — per-subtopic score aggregation

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for GitHub Pages deployment instructions.

## License

MIT
