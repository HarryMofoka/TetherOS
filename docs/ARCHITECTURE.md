# Architecture — TetherOS

## Overview

TetherOS is a Next.js 16 + Tailwind CSS v4 + Prisma + Supabase personal operating system uniting tasks, habits, focus sessions, journaling, and an AI accountability companion.

## Security & Data Layers

1. **Server-Side Auth & Ownership (`lib/auth/session.ts`)**
   - `getAuthenticatedUser()` resolves the signed-in Supabase user on the server.
   - `app/api/tasks/route.ts` and `app/api/habits/route.ts` derive `userId` exclusively from the authenticated session, validate payloads/enums, and scope `PATCH`/`DELETE` queries by `{ id, userId }`.
2. **Habit Streak Integrity (`app/api/habits/route.ts`)**
   - Floors `currentStreak` at `0` on untoggle and updates `bestStreak` whenever a new record is reached.
3. **AI Generation (`app/api/ai/generate/route.ts`)**
   - Supports live OpenAI Chat Completions when `OPENAI_API_KEY` is configured and degrades gracefully to deterministic offline structured responses when running without external API keys.
4. **Rate Limiting, SEO & Hygiene**
   - `lib/security/rate-limiter.ts` prunes expired IP buckets when the map exceeds `MAX_ENTRIES`.
   - `app/robots.ts` and `app/sitemap.ts` expose public marketing routes while disallowing `/api/` and `/dashboard/`.
   - `eslint.config.mjs` excludes legacy reference directories (`new design/**`, `mobile views/**`).
