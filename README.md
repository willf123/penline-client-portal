# Penline — Client Dashboard

A full-stack SaaS client portal for a content writing business. Clients order content with per-word pricing, track progress through production, review and approve deliverables, and manage brand voice, billing, team and settings. Staff get an admin area to triage orders, assign writers, deliver work and manage clients.

**Stack:** Next.js 16 (App Router, Cache Components, Turbopack) · React 19 · TypeScript · Tailwind CSS v4 · Radix UI · Supabase (Auth, Postgres, RLS) · Netlify (planned)

> Status: **Phase 3 (Supabase) complete.** Real authentication, a Postgres schema with Row Level Security on every table, and a data layer where the browser key is read-only and every write is a validated, authorized Server Action. See [PLAN.md](PLAN.md) for the roadmap.

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
npm test        # unit tests (vitest)
npm run test:integration   # data layer + RLS tests against your Supabase project
```

## Setup

1. Create a Supabase project, copy `.env.example` to `.env.local` and fill in the URL and keys.
2. `npx supabase link`, then `npx supabase db push --remote` to apply `supabase/migrations`.
3. In Supabase Auth → URL Configuration, set the Site URL and add `<site>/**` as a redirect URL.
4. Sign up with the address in `ADMIN_EMAIL`; it becomes the staff admin on first sign-in.

## Routes

| Area | Routes |
|---|---|
| Client | `/dashboard`, `/orders`, `/orders/new`, `/orders/[id]`, `/content`, `/calendar`, `/brand`, `/billing`, `/team`, `/settings/*`, `/help` |
| Admin | `/admin`, `/admin/orders`, `/admin/orders/[id]`, `/admin/clients`, `/admin/clients/new`, `/admin/clients/[id]`, `/admin/writers`, `/admin/invoices`, `/admin/pricing`, `/admin/settings` |
| Auth | `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/verify-email`, `/onboarding` |

## Project structure

```
src/
  app/(app)      client portal         app/(admin)  staff admin area
  app/(auth)     auth & onboarding
  components/ui  design-system primitives (Radix-based)
  components/app composed app components (shell, orders, forms…)
  lib/data       data access layer on Supabase (RLS reads, server-side writes)
  lib/supabase   server / admin / browser clients + generated DB types
supabase/migrations  schema, RLS policies, grants
  lib/pricing.ts per-word quote engine
  lib/validation zod schemas shared by client & server
```

Brand name is a placeholder — change it in `src/lib/site.ts`.

---

Designed and built by **William Fiore**.
