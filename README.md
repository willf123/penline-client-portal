# Penline: Client Dashboard

A full-stack SaaS client portal for a content-writing studio. Clients order content with live per-word pricing, follow each piece through production, review and approve deliverables, and manage brand voice, billing, team and settings. Staff run the pipeline from an admin area: triage orders, assign writers and editors, deliver new versions, and manage clients, invoices and pricing.

A portfolio project by **William Fiore**.

![Client dashboard](public/screens/dashboard.png)

## Try it

The landing page has one-click demo sign-in for both sides of the product. You don't need to sign up:

- **Try it as a client:** a seeded workspace with orders in every stage. Place an order, message the team, request a revision or approve a draft.
- **Try it as an admin:** the staff area with a drag-and-drop order board, writer assignment and delivery.

Demo accounts only see sample data. They can't change their email or password, and staff can reset the demo to a fresh state.

| Order detail | Staff order board |
|---|---|
| ![Order detail](public/screens/order.png) | ![Staff order board](public/screens/admin-board.png) |

## Stack

Next.js 16 (App Router, Server Actions, Cache Components, Turbopack) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Radix UI · react-hook-form + zod · Supabase (Auth, Postgres, Row Level Security, Realtime) · Vitest · Netlify (planned)

## How it's built

```
Browser ──(publishable key, read-only)──▶ Postgres (RLS decides every row)
   │
   └──▶ Server Action: zod validation → role guard → RLS read that proves access
                     → write with the secret key (conditional updates) → events + notifications
```

- **Row Level Security on all 15 tables.** The browser key can only SELECT, so anonymous users see nothing and clients see only their own workspace.
- **Writes happen only on the server.** Each mutation is a validated, authorized Server Action that first reads the target through the user's RLS client, then writes with the secret key. Status changes are conditional updates, so concurrent edits fail cleanly instead of overwriting each other.
- **The server never trusts the client.** Prices are recomputed on the server with the same `quote()` function that powers the live quote in the order form.
- **Realtime notifications.** Supabase Realtime pushes new notification rows (RLS-filtered) to the browser as toasts.
- **Auth.** Password and magic-link sign-in, sign-up with email confirmation, password reset, invitations and roles. The demo uses passwordless sign-in: the server mints and verifies a one-time token.
- **Demo isolation.** Demo accounts see only sample rows. This is enforced in SQL, not only in the UI.
- **Tested against the real database.** Integration tests run the full order lifecycle and try to read and write across tenants, both through the app and the raw API. Every cross-tenant attempt fails.

## Getting started

```bash
npm install
npm run dev                # http://localhost:3000
npm run build              # production build
npm run lint
npm run typecheck
npm test                   # unit tests: pricing, validation, export
npm run test:integration   # data layer + RLS tests against your Supabase project
```

### Setup

1. Create a Supabase project, copy `.env.example` to `.env.local` and fill in the URL and keys.
2. `npx supabase link`, then `npx supabase db push --remote` to apply `supabase/migrations`.
3. In Supabase Auth → URL Configuration, set the Site URL and add `<site>/**` as a redirect URL.
4. Sign up with the address in `ADMIN_EMAIL`. It becomes the staff admin on its first sign-in.
5. Open `/` and click a demo button. The demo accounts and sample data are created on the first click.

## Project structure

```
src/
  app/page.tsx          landing page
  app/(app)             client portal          app/(admin)   staff admin area
  app/(auth)            auth & onboarding      app/api       CSV/Markdown/HTML exports
  components/ui         design-system primitives (Radix-based)
  components/app        composed app components (shell, orders, forms…)
  lib/data              data access layer: RLS reads, server-side writes, demo accounts
  lib/actions           Server Actions (validate → authorize → mutate)
  lib/supabase          server / admin / browser clients + generated DB types
  lib/pricing.ts        per-word quote engine (shared by client and server)
  lib/validation        zod schemas shared by client and server
  proxy.ts              session refresh + route gating
supabase/migrations     schema, RLS policies, grants, demo isolation
tests/                  unit + integration (live Supabase)
```

The brand name is a placeholder, set in `src/lib/site.ts`. Roadmap and decisions are in [PLAN.md](PLAN.md).

---

Designed and built by **William Fiore**.
