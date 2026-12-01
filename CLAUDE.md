# CLAUDE.md

Guidance for Claude Code when working in this repository.

@AGENTS.md

## Project

Full-stack SaaS client portal for a content writing business. Clients order content (per-word pricing), track production, review/approve deliverables, and manage brand voice, billing, team and settings. Staff use an admin area to triage orders, assign writers, deliver work and manage clients.

- **Stack:** Next.js 16.4 (App Router, Cache Components, Turbopack) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Radix UI (`radix-ui` unified package) · lucide-react · react-hook-form + zod 4 · recharts · sonner · cmdk · next-themes
- **Planned:** Supabase (auth, Postgres, Storage, Realtime) · Netlify deploy
- **Roadmap & decisions:** [PLAN.md](PLAN.md). Update its Progress section when a phase completes.
- **Brand:** "Penline" is a placeholder, defined only in `src/lib/site.ts`. Credit "William Fiore" in footers and the README.

## Current status

**Phase 1 complete (2026-11-30):** design system, app shell and all client, admin and auth pages.
**Phase 2 complete (2026-12-01):** every action works end to end through Server Actions → data layer → mock DB, which persists to `.data/mock-db.json` (gitignored). There are 31 unit tests, and the order lifecycle was verified in the browser. Auth pages still route without real sign-in, which arrives in Phase 3.

**Next: Phase 3 (Supabase).** Write migrations, RLS and storage, add real auth plus `proxy.ts`, and swap `lib/data` internals and `lib/auth` guards to Supabase. Keep every exported function signature so pages and actions don't change. Grant the staff/admin role to `ADMIN_EMAIL` (from `.env.local`) after that account signs up.

## Commands

```bash
npm run dev          # dev server (port 3000; use 3001+ if busy)
npm run build        # production build — must pass before finishing a phase
npm run lint         # eslint (flat config)
npm test             # vitest unit tests (tests/unit). Uses a temp mock DB via MOCK_DB_FILE, never .data/
npm run typecheck    # tsc --noEmit
npx next typegen     # regenerate route types after adding/renaming routes (PageProps/LayoutProps)
npx supabase <cmd>   # Supabase CLI v3, pinned as a devDependency (config is supabase/config.jsonc)
```

Supabase CLI gotcha: always use the project-local CLI (`npm i` installs it). A bare `npx supabase` without the devDependency fails on Windows with "No matching Supabase CLI binary package found for win32-x64", because npx skips the optional platform binary package.

## Architecture

```
src/
  app/
    (app)/           client portal: dashboard, orders, orders/new, orders/[id], content, calendar, brand, billing, team, settings/*, help
    (admin)/admin/   staff area: overview, orders, orders/[id], clients, clients/new, clients/[id], writers, invoices, pricing, settings
    (auth)/          sign-in, sign-up, forgot-password, reset-password, verify-email, onboarding (split layout with black brand panel)
    globals.css      DESIGN TOKENS (light + dark): the single source of truth for color, radius, shadow, motion
  components/
    ui/              primitives: button, input (Input/Textarea/Field/Label), card, misc (Badge/Avatar/Progress/Skeleton/Kbd/IconTile), overlay (Dialog/Sheet/Menu/Tooltip/Popover), controls (Select/Switch/Checkbox/Tabs/RadioCard/Slider), table
    app/             app-shell (icon rail, mobile sheet, ⌘K palette), page (PageHeader/PageContainer/EmptyState/SettingRow), orders-view (table+board), new-order-form, order-bits (StatusBadge/ContentTypeIcon/OrderStepper), streamed, skeletons
    admin/           admin-only client components
    auth/            auth forms + onboarding
    api/             route handlers: orders/export (CSV), deliverables/[id] (md|txt|html), invoices/[id] (printable HTML), content/export
    legal/           terms + privacy (templates, need legal review)
  lib/
    data/index.ts    DATA ACCESS LAYER: all reads and mutations, plus business rules (status transitions, pricing, events, notifications). Throws DataError
    actions/         Server Actions ("use server"): client.ts, admin.ts. Each one is run(schema, input, fn, {authorize}) from run.ts → ActionResult
    auth.ts          requireUser / requireRole / requireStaff guards (mock now, Supabase session in Phase 3)
    mock/db.ts       mock DB on globalThis + .data/mock-db.json. seed.ts builds it; content.ts holds the sample body
    catalog.ts       content types + default per-word rates, turnarounds, tiers, add-ons, status metadata (label/tone/step/progress)
    pricing.ts       quote(input, rates?) in integer cents + estimateDueDate(). Admin-edited rates live in the DB
    validation/      zod schemas: order.ts, auth.ts, forms.ts (all other forms)
    export.ts        CSV (formula-injection safe), safe Markdown→HTML, filename sanitizing
tests/unit/          pricing, validation, export, data/actions lifecycle + tenant isolation
```

**Mutation pattern:** a client component calls `useAction(action, {success, onError})` from `components/app/use-action.ts` (pending state, toasts, fieldErrors). The action runs `run()`: zod validate → authorize → `lib/data` mutation → `refresh()`. Use `useOptimistic` for instant UI (comments, toggles, board drag, notifications). Destructive actions use `ConfirmDialog`, never `window.confirm`.

## Conventions

- **Design:** follow the reference style. That means a black icon rail, white canvas, hairline-bordered cards (`rounded-lg border shadow-card`), red-orange `primary` accent, Inter, 13px body text, `SettingRow` icon-tile rows and a page title followed by a breadcrumb. Use semantic token classes (`bg-card`, `text-muted-foreground`, `border-border`, `bg-primary`…), never raw hex values, so dark mode keeps working. Check new UI in both themes and at mobile width.
- **Server-first:** pages are async Server Components and fetch through `@/lib/data`. Use `"use client"` only for interactive leaves.
- **Cache Components rules (Next 16):**
  - Wrap every async page with `export default streamed(Page)` from `@/components/app/streamed`. It puts the page in a Suspense boundary, which instant-navigation validation requires.
  - Uncached data, `searchParams` and `params` must be accessed inside Suspense. Layouts that fetch data wrap that part in `<Suspense>`.
  - Don't call `new Date()` or `Date.now()` in server code that might be prerendered. The data layer calls `connection()` first.
  - Because responses stream, `notFound()` returns HTTP 200 with the 404 UI. Put status-sensitive redirects in `next.config.ts` `redirects()`.
- **Next 16 APIs:** `params` and `searchParams` are Promises. Type pages with the global `PageProps<"/route">` / `LayoutProps<"/route">` and run `npx next typegen` after adding routes. Middleware is `proxy.ts`, not `middleware.ts`. Read `node_modules/next/dist/docs/` before using unfamiliar APIs.
- **Forms:** react-hook-form + `zodResolver` with schemas from `lib/validation`. Use `useWatch`, not `watch()` (React Compiler lint).
- **Lint:** the React hooks rules are strict. Don't call setState synchronously inside an effect; use `useSyncExternalStore` for mounted checks. No `Date.now()` in component scope (purity rule): use a module-level helper.
- **Dialogs inside forms:** React events bubble through portals, so a `<form>` inside a dialog that's nested in another form also submits the outer one. Keep dialogs outside other forms, and `stopPropagation()` in dialog form submits.
- **Server-side trust:** never accept prices, status or ownership from the client. The server recomputes price with `quote()`, and client reads use `getClientOrder` / `getDeliverable` scoped to the current org.
- **zod 4:** use `z.partialRecord` for enum-keyed partial maps, because `z.record(z.enum(...))` requires every key.
- **Money:** integer cents everywhere. Format with `formatCurrency()` from `lib/utils`.
- **Accessibility:** labelled inputs through `Field`, `aria-label` on icon-only buttons, `aria-current` on nav, skip link, and `prefers-reduced-motion` respected.

## Environment & secrets

- Windows + PowerShell. Use the Write or Edit tools for code. PowerShell expands `${...}` and backticks inside template literals, and `Set-Content -Encoding utf8` / `ConvertTo-Json` write a BOM, which breaks `package.json` (Turbopack then caches the error, so clear `.next`). Edit JSON with node.
- Secrets go in `.env.local` only (gitignored via `.env*`). `.env.example` is the committed template (un-ignored with `!.env.example`). Never commit keys.
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (browser-safe), `SUPABASE_SECRET_KEY` (server only, bypasses RLS, never `NEXT_PUBLIC_`).
- Staff admin account: set in `ADMIN_EMAIL` in `.env.local`. Grant it the staff/admin role once it signs up (Phase 3). Keep personal emails and the Supabase project ref out of committed files, because the repo is public.
- Supabase project created 2026-12-01. The URL and both keys (new `sb_publishable_` / `sb_secret_` format) are in `.env.local`, verified 2026-12-01. Auth URL config is done (Site URL `http://localhost:3000`, redirect `http://localhost:3000/**`). Email provider is on, with confirmation required. Google is not enabled yet. `supabase init` is done, and the CLI is logged in and linked (2026-12-01). The project is in us-east-1 on Postgres 17, and the remote database has no migrations yet. Database access works through the login role with no password needed (verified with `npx supabase migration list --remote`). Use `--remote`; `--linked` is deprecated in CLI v3. The user fills in the keys themselves; never ask them to paste keys in chat. The CLI link (`npx supabase login` + `npx supabase link`) must be run by the user because it's interactive.
- The repo will be public: scan for secrets before every push. Commit or push only when asked.

## Maintaining this file

Update this file whenever the project changes in a way a future session needs to know about. That includes a phase completing, new architecture or conventions, new commands, env vars, gotchas, or decisions from the user. Keep it concise and accurate, and remove anything that's no longer true.
