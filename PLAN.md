# Client Dashboard — Build Plan

A SaaS client portal for a content writing business. Clients can see every order and its progress, place new content orders, review and approve deliverables, manage brand guidelines, billing and team members, and configure their workspace.

**Stack:** Next.js (App Router, latest stable, TypeScript) · Tailwind CSS v4 · Supabase (Auth, Postgres, Storage, Realtime) · Netlify
**Design source:** screenshots you supply. Every visual decision comes from them and is turned into design tokens, so the whole app (auth pages and landing page included) stays consistent.

---

## 0. Guiding principles

1. **The design system comes first.** The screenshot becomes tokens (color, type scale, radius, shadow, spacing, motion) before any page gets built. Pages are composed from primitives, never styled one at a time.
2. **A data layer behind an interface.** Phase 2 runs on a local mock repository and Phase 3 swaps in Supabase behind the same interface. The UI doesn't change when the backend arrives.
3. **Server-first.** Pages use React Server Components and mutations use Server Actions validated with Zod. Client components are used only where interaction needs them.
4. **Secure by default.** Row Level Security on every table, tenant isolation by organization, no service-role key anywhere client-side, and a secret scan before every push (the repo is public).
5. **Each phase ends with a green build, a manual walkthrough and a commit.** You review before we move on.

---

## 1. Product scope (what the client can do)

### Information architecture
| Route | Purpose |
|---|---|
| `/dashboard` | Overview: KPI cards (active orders, words delivered this month, avg. turnaround, credits/balance), production pipeline by stage, upcoming deadlines, recent activity feed, "needs your review" callout |
| `/orders` | All orders in a table view (sort, filter, search, paginate) and a Kanban view by status. Saved filters, bulk actions, CSV export |
| `/orders/new` | Multi-step order form (see below) |
| `/orders/[id]` | Order detail: status timeline/stepper, brief, deliverables, inline comments thread, file attachments, revision requests, approve/accept, activity log |
| `/content` | Library of delivered content: preview, download (DOCX/MD/HTML), copy, filter by project/type/tag |
| `/calendar` | Content calendar: due dates and scheduled publish dates |
| `/brand` | Brand profiles: voice and tone, audience personas, do/don't words, reference links, sample content. Selectable during ordering |
| `/billing` | Plan/credits, usage meter, invoices list, payment method (mock UI until a payment provider is chosen) |
| `/team` | Invite members, roles (Owner / Admin / Member / Viewer), pending invites |
| `/settings` | Profile, Workspace, Notifications (email/in-app per event), Appearance (light/dark/system, density), Security (password, sessions, MFA), API/integrations placeholder, Danger zone |
| `/help` | FAQ, contact support, changelog |

### Global UI
- Collapsible sidebar, top bar, workspace switcher, user menu
- **⌘K command palette** (navigate, create order, search orders)
- Notifications popover (Realtime in Phase 3)
- Toasts, skeleton loaders, empty states, error boundaries, 404/500 pages
- Dark mode, fully responsive (mobile nav drawer), keyboard accessible (WCAG 2.2 AA)

### New order form ("high quality but simple")
Multi-step with a persistent summary/price panel. Drafts autosave.
1. **Type:** blog post, SEO article, landing page copy, email sequence, product descriptions, social posts, whitepaper, case study, ghostwriting, other
2. **Details:** title/topic, target keywords, word count (slider plus presets), quantity, tone, audience, brand profile, reference URLs, attachments
3. **Options:** turnaround (standard / rush), extras (SEO optimization, images sourcing, meta description, CMS upload), priority
4. **Review:** summary, live price or credit estimate, due date estimate, terms checkbox, submit

Validation uses a single Zod schema shared by client and server.

### Order lifecycle (statuses)
`draft → submitted → in_progress (writing) → in_review (editing/QA) → delivered → revision_requested → completed` (plus `cancelled`, `on_hold`)

---

## 2. Technical architecture

```
src/
  app/
    (marketing)/          landing, pricing, about, legal
    (auth)/               sign-in, sign-up, forgot-password, reset-password, verify, auth/callback
    (app)/                authenticated shell: dashboard, orders, content, calendar, brand, billing, team, settings, help
    api/                  route handlers (webhooks, exports)
  components/
    ui/                   primitives (Button, Input, Select, Dialog, Sheet, Tabs, Table, Badge, Card, Tooltip, Toast…), Radix-based, shadcn-style
    app/                  composed app components (Sidebar, OrderTable, KanbanBoard, StatusBadge, Timeline, KpiCard…)
    marketing/
  lib/
    data/                 repository interface + mock impl (Phase 2) + supabase impl (Phase 3)
    supabase/             server/browser/proxy clients (@supabase/ssr)
    validation/           zod schemas
    utils/
  styles/                 tokens.css (from screenshot), globals.css
proxy.ts (middleware)     session refresh + route protection
supabase/
  migrations/             SQL schema, RLS, triggers, functions
  seed.sql
  tests/                  pgTAP RLS tests
tests/
  unit/                   Vitest + Testing Library
  e2e/                    Playwright
```

**Libraries:** Radix UI primitives, lucide-react icons, react-hook-form + zod, TanStack Table, Recharts (charts), date-fns, sonner (toasts), cmdk (command palette), next-themes, @dnd-kit (Kanban). Only well-maintained, tree-shakeable packages.

---

## 3. Data model (Supabase / Postgres)

| Table | Key columns |
|---|---|
| `profiles` | id (= auth.users.id), full_name, avatar_url, timezone, theme |
| `organizations` | id, name, slug, logo_url, plan, credit_balance |
| `memberships` | org_id, user_id, role (owner/admin/member/viewer) |
| `invitations` | org_id, email, role, token, expires_at |
| `brand_profiles` | org_id, name, voice, tone, audience, dos, donts, references |
| `orders` | org_id, created_by, number, title, content_type, status, word_count, quantity, turnaround, due_at, price_cents/credits, brief (jsonb), brand_profile_id, priority |
| `order_events` | order_id, actor_id, type, from_status, to_status, payload, created_at (timeline/audit) |
| `deliverables` | order_id, version, title, body (md), file_path, word_count, delivered_at |
| `comments` | order_id, author_id, body, deliverable_id?, created_at |
| `revision_requests` | order_id, deliverable_id, notes, status |
| `attachments` | order_id, storage_path, name, size, mime |
| `invoices` | org_id, number, amount_cents, status, issued_at, pdf_path |
| `notifications` | user_id, org_id, type, payload, read_at |
| `notification_prefs` | user_id, event, email, in_app |

- **RLS:** every org-scoped table checks membership through a `security definer` helper `is_org_member(org_id)` / `has_org_role(org_id, role)`. Viewers are read-only, members can create orders, admins/owners manage team, billing and settings.
- **Triggers:** auto-create a profile and personal org on sign-up, write an `order_events` row on status change, auto-increment order numbers per org, fan out notifications.
- **Storage buckets:** `attachments`, `deliverables`, `avatars` (private, path-prefixed by org_id, with RLS on `storage.objects`).
- **Realtime:** order status, comments and notifications.
- Types generated with `supabase gen types` → fully typed queries.

---

## 4. Phased delivery

### Phase 1: Design system and static UI (from your screenshot)
1. Scaffold Next.js + TS + Tailwind v4, ESLint, Prettier, path aliases, git init, `.gitignore` (file).
2. Analyze the screenshot and extract tokens: palette (light and dark), typography (font pairing, scale, weights, tracking), radii, shadows/elevation, borders, spacing rhythm, icon style, motion. Document them in `tokens.css`.
3. Build the primitive component library and a hidden `/styleguide` page to verify every primitive in both themes.
4. Build the app shell (sidebar, topbar, command palette, notifications) and every page from §1 with static content.
5. Build all auth pages in the same visual language: sign-in, sign-up, forgot/reset password, email verification, magic-link sent, onboarding (create workspace, first brand profile).
6. **Checkpoint:** visual review against the screenshot at desktop, tablet and mobile in light and dark mode.

### Phase 2: Interactive with local data and working routes
1. Define the `DataRepository` interface and implement a mock in-memory repo backed by localStorage, with realistic seed data (~40 orders across all statuses, deliverables, comments, invoices, team).
2. Wire everything: table sorting/filtering/search/pagination (URL-synced search params), Kanban drag between statuses, the full order form with validation, autosaved drafts and price calc, order detail actions (comment, approve, request revision), settings forms, team invites, theme toggle.
3. Loading/empty/error states for every view; `not-found` and `error` boundaries; route guards stubbed.
4. **Checkpoint:** click through every route and every primary action, with no dead links or console errors.

### Phase 3: Auth and database (Supabase)
1. Supabase project and local dev (Supabase CLI + Docker, if available), migrations, RLS, triggers, seed. Keys go in `.env.local` only, and project MCP (if used) references `${VAR}`.
2. Auth: email/password, magic link, Google OAuth, password reset, email confirmation, `auth/callback` route. Sessions use `@supabase/ssr` cookies. Server checks use `getUser()`/`getClaims()`, never trusting `getSession()` alone.
3. `proxy.ts` (Next 16 middleware) refreshes the session and redirects: unauthenticated `(app)` → `/sign-in?next=…`, authenticated `(auth)` → `/dashboard`.
4. Swap the mock repo for the Supabase repo. Mutations become Server Actions with Zod, plus `revalidatePath`/optimistic UI.
5. Storage uploads (signed URLs), Realtime subscriptions for status, comments and notifications.
6. Team invitations end-to-end; role-based UI gating mirrors the RLS policies.
7. **Checkpoint:** two test accounts in different orgs confirm that neither can see the other's data (UI and direct API).

### Phase 4: Landing page
Hero, social proof/logos, how it works, content types offered, dashboard showcase (real screenshots of our app), pricing, testimonials, FAQ, CTA, footer. SEO metadata, OG image, sitemap, robots, structured data. Same design tokens. The footer credits William Fiore.

### Phase 5: End-to-end hardening sweep
- **Session revocation (decided):** reads keep `getClaims()` (fast; RLS hides data once memberships are gone). Every write also calls `getUser()`, which the auth server rejects immediately for ended sessions and deleted users.
- **Security:** RLS pgTAP tests per table/role, IDOR checks, server-action authorization review, input validation, file-upload type/size limits, security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy) in `next.config`/`netlify.toml`, rate limiting, `npm audit`, secret scan of git history.
- **Testing:** Vitest unit tests (schemas, pricing, utils, components); Playwright e2e covering sign-up → onboarding → create order → comment → approve, auth redirects, password reset, role restrictions and cross-tenant denial.
- **Quality:** TypeScript strict with zero errors, lint clean, axe accessibility audit, Lighthouse (target ≥ 90 on all categories), bundle analysis, image optimization, Core Web Vitals.
- **UX polish:** micro-interactions, focus states, reduced-motion support, copy review.

### Phase 6: Deploy to Netlify and retest
1. `netlify.toml` (Next.js runtime via OpenNext adapter), env vars in the Netlify UI (never committed), Supabase Auth site URL and redirect URLs for the production and deploy-preview domains, Google OAuth redirect URIs.
2. Production Supabase project: run migrations; the demo accounts and sample data are created on the first demo click. Set `NEXT_PUBLIC_SITE_URL` and fill `site.repoUrl` in `src/lib/site.ts` (shows the GitHub link on the landing page).
3. Run the Playwright suite against the live URL, plus a manual smoke test of auth emails, OAuth, uploads, Realtime, and the headers check (securityheaders.com).
4. Push to a public GitHub repo after the secret scan, with a README (screenshots, stack, architecture, setup).

---

## 5. Definition of done
- All routes work, with no console errors, in both themes and at all breakpoints
- Cross-tenant access is impossible (proven by tests)
- e2e suite green locally **and** against production
- Lighthouse ≥ 90, axe has no serious violations
- No secrets in the repo or its history; README complete

---

## 6. Decisions (2026-11-30)
- **Admin area:** yes, at `/admin` (order queue, assignment, delivery, clients, writers, invoices, pricing).
- **Billing:** mock UI for now (no payment provider).
- **Pricing:** per word, by content type, with tier/turnaround multipliers and add-ons (`src/lib/pricing.ts`).
- **Design reference:** a black icon rail, white canvas, hairline-bordered cards, red-orange accent, Inter. Tokens are in `src/app/globals.css`.
- **Brand name:** "Penline" is a placeholder in `src/lib/site.ts`, pending the real name.
- **Email notifications:** Supabase auth emails only until decided.

## 7. Progress
- [x] Phase 1: design system, app shell, all client/admin/auth pages (mock data, 35 routes, build green)
- [x] Phase 2: full interactivity on local data (2026-12-01). Server Actions + mock DB, 31 unit tests, lifecycle verified in the browser
- [x] Phase 3: Supabase auth + DB (2026-12-01): migrations + RLS (read-only public API, server-side writes), real auth + proxy.ts, data layer on Supabase, Realtime notifications, 12 integration tests incl. cross-tenant + direct-API denial, browser-verified. Deferred (portfolio project): custom SMTP/email templates, Google OAuth enablement, Storage
- [x] Phase 4: landing page (2026-12-01): static `/` with real app screenshots, pricing from the live `quote()`, "How it's built" architecture section, FAQ, SEO (metadata, OG image, sitemap, robots, JSON-LD). One-click passwordless demo for both roles (client + admin) with RLS demo isolation (migration 4) and a staff "Reset demo data" action. Testimonials dropped (would be fabricated for a portfolio project); a "sample clients in the demo" strip replaces the logo wall
- [x] Phase 5: hardening sweep (2026-12-01). Fixed a privilege escalation (staff rows/invites created from the public demo could be claimed by signing up with that email → real staff admin) and an IDOR (invoice status without an RLS check). Added: getUser() revocation check on every write, Postgres-backed rate limits (auth per IP, writes per user, demo sign-in), security headers + sandboxed CSP on HTML downloads, bounded validation everywhere, WCAG AA contrast tokens. Tests: 23 unit, 19 integration (every table checked for anon reads and direct writes; escalation test verified to fail without the fix), 16 Playwright e2e with axe in light + dark. Lighthouse 100/100/100 (a11y, best practices, SEO); LCP 2.5 s on throttled mobile, CLS 0. `npm audit`: 0 vulnerabilities; git history secret scan clean. Not done: pgTAP (covered by the integration tests instead), file uploads (the app has none), scheduled demo reset (manual reset button for now)
- [x] Phase 6: Netlify deploy + retest (2026-12-01). Live at https://penline-client-portal.netlify.app, Git-connected (pushes to master deploy). Env vars set via the Netlify CLI (secret key marked secret, deploy contexts only). Verified live: all 16 Playwright e2e tests (incl. axe light/dark), security headers, Supabase origins in the CSP, Realtime toast, per-IP rate limits keyed by the real client IP, Lighthouse 100/100/100

### Notes for Phase 3
- Next 16 has `cacheComponents` on. Every async page is wrapped with `streamed()` (a Suspense boundary) for instant navigations. Keep data fetching inside Suspense.
- Because responses stream, `notFound()` inside pages returns HTTP 200 with the 404 UI and `noindex`. Use the config `redirects()` for redirects that need a real status.
