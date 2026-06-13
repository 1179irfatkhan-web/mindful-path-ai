# Mindspring — AI Mental Wellness Tracker

An AI-powered mental wellness companion for students preparing for India's
toughest competitive exams (JEE, NEET, UPSC, CAT, GATE, CUET).

## Features
- **Auth** — email/password sign-up & sign-in with protected routes
- **Daily mood tracking** — Happy / Neutral / Sad / Stressed / Burnout with notes
- **Journaling** — create, edit, delete entries with rich free-form writing
- **AI Journal Analysis** — Google Gemini surfaces emotion, stress, burnout
  risk, motivation, hidden triggers, and a wellness score
- **Personal recommendations** — coping, breathing, mindfulness, study tweaks
- **AI Wellness Companion** — streaming chatbot with threaded history,
  empathetic tone & crisis-aware safety guidance
- **Dashboard & analytics** — mood trends, stress/burnout/motivation lines,
  trigger map, weekly wellness score
- Glassmorphic dark UI, mobile-first responsive, keyboard accessible

## Stack
- TanStack Start (React 19 + Vite 7) + TypeScript
- Tailwind CSS v4 design tokens with `oklch` palette
- Lovable Cloud (managed Postgres + auth) — RLS on every table
- Lovable AI Gateway (Gemini) via the Vercel AI SDK
- Recharts for analytics, Sonner for toasts

## Run locally
```bash
bun install
bun dev
```

## Environment
Variables are auto-provisioned by Lovable Cloud. For self-hosting copy
`.env.example` to `.env` and fill in:
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`
- `LOVABLE_API_KEY` (for the AI gateway)

## Project structure
```
src/
  routes/                file-based routing (TanStack Router)
    _authenticated/      protected pages (dashboard, mood, journal, companion, profile)
    api/chat.ts          streaming chat endpoint
  lib/
    ai-gateway.server.ts Lovable AI Gateway provider
    wellness.functions.ts createServerFn handlers (AI analysis, threads)
  components/            reusable UI (app shell, mood picker, shadcn primitives)
  integrations/supabase  generated Supabase clients
```

## Safety
Mindspring is **not** a substitute for professional care. The companion
prompts users toward iCall (+91 9152987821) and Vandrevala Foundation
(1860 2662 345) when crisis signals appear in their writing or chats.

## Deploying
Publish from Lovable, or deploy any TanStack Start build (Vercel /
Cloudflare Workers). The repo is GitHub-ready — push and connect.
