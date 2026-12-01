# Penline — Client Dashboard

A full-stack SaaS client portal for a content writing business. Clients order content with per-word pricing, track progress through production, review and approve deliverables, and manage brand voice, billing, team and settings. Staff get an admin area to triage orders, assign writers, deliver work and manage clients.

**Stack:** Next.js 16 (App Router, Cache Components, Turbopack) · React 19 · TypeScript · Tailwind CSS v4 · Radix UI · Supabase (planned) · Netlify (planned)

> Status: **Phase 2 complete.** Every page and action works through Server Actions against a local mock database. Supabase is next. See [PLAN.md](PLAN.md) for the roadmap.

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
npm test        # unit tests (vitest)
```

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
  lib/data       data access layer — mock today, Supabase in Phase 3
  lib/pricing.ts per-word quote engine
  lib/validation zod schemas shared by client & server
```

Brand name is a placeholder — change it in `src/lib/site.ts`.

---

Designed and built by **William Fiore**.
