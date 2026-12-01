# CLAUDE.md

Guidance for Claude Code when working in this repository.

@AGENTS.md

## Project

Full-stack SaaS client portal for a content writing business. Clients order content (per-word pricing), track production, review/approve deliverables, and manage brand voice, billing, team and settings. Staff use an admin area to triage orders, assign writers, deliver work and manage clients.

- **Stack:** Next.js 16.4 (App Router, Cache Components, Turbopack) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Radix UI (`radix-ui` unified package) · lucide-react · react-hook-form + zod 4 · recharts · sonner · cmdk · next-themes
- **Backend:** Supabase (Auth, Postgres + RLS) via `@supabase/ssr` · **Hosting:** Netlify (live)
- **Roadmap & decisions:** [PLAN.md](PLAN.md). Update its Progress section when a phase completes.
- **Brand:** "Penline" is a placeholder, defined only in `src/lib/site.ts`. Credit "William Fiore" in footers and the README.

## Current status

**Phase 1 complete (2026-11-30):** design system, app shell and all client, admin and auth pages.
**Phase 2 complete (2026-12-01):** every action works end to end through Server Actions → data layer.
**Phase 3 complete (2026-12-01):** Supabase is live. Schema + RLS migrations are applied to the hosted project, real auth works (password, magic link, sign-up with email confirmation, reset, sign-out; Google is wired but hidden behind `NEXT_PUBLIC_GOOGLE_AUTH`), `src/proxy.ts` gates routes, and the whole data layer runs on Supabase. The mock DB is gone. Verified with 13 integration tests (incl. demo-admin isolation) (lifecycle, tenant isolation, direct-API write/read denial) and a browser pass (sign-in → onboarding → order → message → staff admin → sample data).
Live notifications: `components/app/use-live-notifications.ts` subscribes to Realtime INSERTs on the user's `notifications` rows (RLS-filtered) → toast + `router.refresh()`.
**Purpose:** a portfolio piece for recruiters, not a live client-onboarding product. Prioritize polish, demo access and the README/architecture story; custom SMTP, Google OAuth setup and Storage are deferred unless asked.

**Phase 4 complete (2026-12-01):** static landing page at `src/app/page.tsx` (public; `proxy.ts` no longer redirects `/`). Showcase images are real app captures in `public/screens/` (1783×1035; retake them at a ~1442px viewport with the Next dev indicator removed, crop the scrollbar, and keep the `width`/`height` props in sync). SEO: `layout.tsx` metadata, `opengraph-image.tsx` (ImageResponse: any div with more than one child needs `display: flex`), `sitemap.ts`, `robots.ts`, JSON-LD. The footer links to `site.repoUrl`.

**GitHub:** public repo https://github.com/willf123/penline-client-portal (`origin`, branch `master`). Commits in this repo use the GitHub noreply email (local `user.email`), so the personal email stays out of the public history. Keep it that way: never commit with a personal email.

**Public demo:** "Try it as a client / admin" buttons (`components/landing/demo-buttons.tsx`) call `demoSignInAction(role)`. The server mints a magic-link token with the secret key (`demoLoginToken` in `lib/data/demo-accounts.ts`) and verifies it right away, so the demo accounts have no password. Accounts: `demo.client@example.com` (owner of the "Wavespace" workspace) and `demo.admin@example.com` (staff admin), defined in `lib/data/demo-constants.ts` and mirrored in SQL by `is_demo_user()`. They're created and seeded on the first click (`ensureDemoReady`). Demo isolation (migration 4): demo users see only `is_demo` / sample rows, never real staff, clients or support messages; rows the demo admin creates are tagged `is_demo`; `notifyStaff(n, demo)` routes demo notifications to the demo admin only. Demo accounts can't change their email or password. Staff "Reset demo data" (admin settings) rebuilds everything from `lib/demo/seed.ts`.

**Phase 5 complete (2026-12-01):** hardening sweep. What's in place and must stay true:
- **Demo can't grant real access:** `afterSignIn` never links an `is_demo` staff row or accepts an invitation into an `is_demo` org (anyone can create those from the public demo). The `ADMIN_EMAIL` bootstrap forces `is_demo: false`. Demo admin can't load/remove sample data (`requireRealStaff` in `demo.ts`), only reset it.
- **Writes:** `run()` calls `guardWrite(userId)` (core.ts) after the role check: `getUser()` revocation check (a signed-out/deleted user's JWT still passes `getClaims()` for up to 1h) + 60 writes/min/user. Every staff mutation proves access with an RLS read first (incl. `setInvoiceStatus`).
- **Rate limits:** Postgres fixed window, `rate_limit_hit()` (migration 5, service_role only) via `rateLimit(key, limit, seconds)`. Per IP (`x-nf-client-connection-ip` on Netlify): sign-in 20/5 min, sign-up 5/h, email links 5/15 min, demo 10/10 min (→ `/sign-in?error=demo_busy`). Fails open on DB errors.
- **Headers:** CSP + HSTS + XFO + nosniff + Referrer-Policy + Permissions-Policy + COOP in `next.config.ts` (`'unsafe-inline'` scripts because nonces would make every page dynamic; no `upgrade-insecure-requests`, it breaks local http prod runs). HTML downloads (deliverables, invoices) also get `DOCUMENT_HEADERS` (sandboxed CSP).
- **Validation:** every string/array/record in `lib/validation` has a max.
- **Accessibility:** axe (WCAG 2.1 AA) runs in the e2e suite, light and dark; Lighthouse a11y/best-practices/SEO = 100 on `/`. Contrast-safe tokens: light `--primary` is `#d03119` (bright `#ff3b1f` only on the logo/focus ring), dark primary buttons use near-black text, `Avatar` darkens its fill (`legibleFill`), `Progress` takes a `label`. Don't hardcode `text-white` on `bg-primary`; use `text-primary-foreground`.

**Phase 6 complete (2026-12-01): live at https://penline-client-portal.netlify.app.** Netlify project `penline-client-portal` (team WillF), Git-connected to `master` (every push deploys), built by Netlify's OpenNext adapter from `netlify.toml`. The repo is linked for the CLI (`.netlify/`, gitignored); use `npx netlify-cli@latest …` (no global install). Env vars live in Netlify (`npx netlify-cli env:list`): the 4 from `.env.local` + `NEXT_PUBLIC_SITE_URL`. `SUPABASE_SECRET_KEY` is a secret, so it's set only for the production/deploy-preview/branch-deploy contexts (`--secret --context …`; secrets can't be set for dev). `NEXT_PUBLIC_*` and the CSP's Supabase origin are baked in at build, so rebuild after changing them (`npx netlify-cli api createSiteBuild` with `{"site_id":…,"body":{"clear_cache":true}}`; pass JSON from Bash, PowerShell 5.1 mangles the quotes). Netlify replaces our HSTS max-age with its own (1 year). Retest live: `E2E_BASE_URL=https://penline-client-portal.netlify.app npm run test:e2e`.
Supabase Auth must list `https://penline-client-portal.netlify.app/**` in Redirect URLs (user step) for sign-up confirmation and reset emails.

## Commands

```bash
npm run dev          # dev server (port 3000; use 3001+ if busy)
npm run build        # production build — must pass before finishing a phase
npm run lint         # eslint (flat config)
npm test             # vitest unit tests (tests/unit): pricing, validation, export
npm run test:integration  # tests/integration against the LIVE Supabase project: creates throwaway @example.com users/orgs, deletes them after
npm run test:e2e     # Playwright + axe against `next start -p 3100` (run `npm run build` first) or E2E_BASE_URL; throwaway account per run
npm run typecheck    # tsc --noEmit
npx next typegen     # regenerate route types after adding/renaming routes (PageProps/LayoutProps)
npx supabase <cmd>   # Supabase CLI v3, pinned as a devDependency (config is supabase/config.jsonc)
```

Run vitest from PowerShell (or any shell whose cwd uses an uppercase `C:`). From Git Bash (`/c/...`) every suite fails with "Cannot read properties of undefined (reading 'config')": the lowercase drive letter makes vitest load twice.

Migrations: `npx supabase migration new <name>`, write SQL, then `npx supabase db push --remote --yes` (the CLI refuses hosted changes in agent mode without `--yes`; ask the user before the first push of a session). Regenerate types after every schema change: `npx supabase gen types --remote --lang typescript --schema public > src/lib/supabase/database.types.ts`.

Type generation on Windows PowerShell 5.1: `Out-File -Encoding utf8NoBOM` doesn't exist and `utf8` writes a BOM, so redirect through cmd: `cmd /c "npx supabase gen types --remote --lang typescript --schema public > src\lib\supabase\database.types.ts 2>nul"`.

E2E gotchas: `next start` must be restarted after a rebuild (Playwright reuses a running server on 3100). Local requests come from `::1`, so global-setup clears the loopback auth/demo throttle keys each run. Fill inputs on freshly navigated pages inside `expect(...).toPass()` (hydration resets controlled inputs), and wait for the Server Action POST before reloading.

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
    data/            DATA ACCESS LAYER (import from "@/lib/data" only). index.ts re-exports:
      core.ts        DataError, must(), row mappers, getAuth() (verified JWT via getClaims + RLS rows, React cache), getSession() (client portal: redirects to sign-in/onboarding), requireOrgAuth/requireStaffAuth, getRates, logEvent/notifyOrg/notifyStaff
      reads.ts       all reads through the user's RLS client
      mutations.ts   client mutations · admin.ts staff mutations · account.ts afterSignIn/createWorkspace/acceptPendingInvites · demo.ts sample data · demo-accounts.ts / demo-constants.ts public demo sign-in + reset · text.ts toExcerpt
    actions/         Server Actions ("use server"): client.ts, admin.ts, auth.ts (sign-in/up, magic link, Google, reset, sign-out). Each data one is run(schema, input, fn, {authorize}) from run.ts → ActionResult
    auth.ts          requireUser / requireRole / requireStaff guards (on getAuth)
    supabase/        server.ts (cookie client, per request) · admin.ts (secret key, server-only) · client.ts (browser) · env.ts · database.types.ts (generated)
    demo/            seed.ts + content.ts: sample data for the public demo ("Reset demo data" in admin settings)
  components/landing/ demo-buttons (one-click demo sign-in) · app/page.tsx is the landing page
    catalog.ts       content types + default per-word rates, turnarounds, tiers, add-ons, status metadata (label/tone/step/progress)
    pricing.ts       quote(input, rates?) in integer cents + estimateDueDate(). Admin-edited rates live in the DB
    validation/      zod schemas: order.ts, auth.ts, forms.ts (all other forms)
    export.ts        CSV (formula-injection safe), safe Markdown→HTML, filename sanitizing
  proxy.ts           session refresh + optimistic gating (signed-out → /sign-in?next=…, API → 401, signed-in on auth pages → /dashboard)
  app/auth/callback  email-link + OAuth landing (code or token_hash) → afterSignIn → redirect
supabase/migrations  schema, RLS, grants (applied to the hosted project)
tests/unit/          pricing, validation, export
tests/integration/   real Supabase: lifecycle, tenant isolation, direct-API denial (every table), demo escalation, revocation, rate limits
tests/e2e/           Playwright + axe: public pages/headers, client flow, one-click demo (light + dark a11y)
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
- **Security model (Supabase):** RLS is on for every table and the publishable key is READ-ONLY (only SELECT policies; no INSERT/UPDATE/DELETE granted to anon/authenticated). Reads go through the user's RLS client (`userDb()`). Writes happen only in `lib/data` with `adminDb()` (secret key), after the action guard AND an RLS read that proves access (e.g. `requireClientOrder`). Status changes are conditional updates (`.eq("status", expected)`) so races fail cleanly. Never import `lib/supabase/admin` outside `lib/data`. New tables need explicit grants (this project doesn't auto-grant): `grant select … to authenticated` + RLS policy; service_role gets default privileges from migration 3.
- **Identity:** staff = row in `staff_members` with `user_id`; org membership = `memberships`. `afterSignIn` (only for confirmed emails) links staff rows by email, makes `ADMIN_EMAIL` a staff admin, and accepts `invitations`. Team member ids are user ids; pending invites are `invite:<uuid>`. All ids are UUIDs; reads return null for non-UUID ids (`isUuid`).
- **Server-side trust:** never accept prices, status or ownership from the client. The server recomputes price with `quote()`, and client reads use `getClientOrder` / `getDeliverable` scoped to the current org.
- **zod 4:** use `z.partialRecord` for enum-keyed partial maps, because `z.record(z.enum(...))` requires every key.
- **Money:** integer cents everywhere. Format with `formatCurrency()` from `lib/utils`.
- **Accessibility:** labelled inputs through `Field`, `aria-label` on icon-only buttons, `aria-current` on nav, skip link, and `prefers-reduced-motion` respected.

## Environment & secrets

- Windows + PowerShell. Use the Write or Edit tools for code. PowerShell expands `${...}` and backticks inside template literals, and `Set-Content -Encoding utf8` / `ConvertTo-Json` write a BOM, which breaks `package.json` (Turbopack then caches the error, so clear `.next`). Edit JSON with node.
- Secrets go in `.env.local` only (gitignored via `.env*`). `.env.example` is the committed template (un-ignored with `!.env.example`). Never commit keys.
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (browser-safe), `SUPABASE_SECRET_KEY` (server only, bypasses RLS, never `NEXT_PUBLIC_`), `ADMIN_EMAIL`, optional `NEXT_PUBLIC_SITE_URL` (email/OAuth redirect base) and `NEXT_PUBLIC_GOOGLE_AUTH=true` (shows the Google button once the provider is enabled).
- Staff admin account: set in `ADMIN_EMAIL` in `.env.local`. It becomes a staff admin automatically on its first confirmed sign-in (`afterSignIn`). Keep personal emails and the Supabase project ref out of committed files, because the repo is public.
- Supabase project created 2026-12-01. The URL and both keys (new `sb_publishable_` / `sb_secret_` format) are in `.env.local`, verified 2026-12-01. Auth URL config is done (Site URL `http://localhost:3000`, redirect `http://localhost:3000/**`). Email provider is on, with confirmation required. Google is not enabled yet. Supabase's built-in email sender only delivers to the project team's own addresses and is heavily rate-limited, so real client sign-ups need custom SMTP (e.g. Resend) before launch. `supabase init` is done, and the CLI is logged in and linked (2026-12-01). The project is in us-east-1 on Postgres 17, and 5 migrations are applied (schema+RLS, invoice numbers, service_role grants, demo isolation, rate limits). Database access works through the login role with no password needed (verified with `npx supabase migration list --remote`). Use `--remote`; `--linked` is deprecated in CLI v3. The user fills in the keys themselves; never ask them to paste keys in chat. The CLI link (`npx supabase login` + `npx supabase link`) must be run by the user because it's interactive.
- The repo will be public: scan for secrets before every push. Commit or push only when asked.

## Maintaining this file

Update this file whenever the project changes in a way a future session needs to know about. That includes a phase completing, new architecture or conventions, new commands, env vars, gotchas, or decisions from the user. Keep it concise and accurate, and remove anything that's no longer true.
