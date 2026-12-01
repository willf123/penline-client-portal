import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Check,
  CircleCheckBig,
  Database,
  FileCheck2,
  KeyRound,
  LayoutDashboard,
  Lock,
  MessagesSquare,
  PenLine,
  Radio,
  Send,
  ServerCog,
  ShieldCheck,
  TestTubes,
} from "lucide-react";
import { Logo } from "@/components/app/logo";
import { CONTENT_ICONS } from "@/components/app/order-bits";
import { DemoButtons } from "@/components/landing/demo-buttons";
import { Button } from "@/components/ui/button";
import { ADD_ONS, CONTENT_TYPES, TIERS, TURNAROUNDS } from "@/lib/catalog";
import { quote } from "@/lib/pricing";
import { site } from "@/lib/site";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: order, track and approve written content` },
  description: `${site.description} A full-stack portfolio project by ${site.author}: Next.js 16, Supabase with Row Level Security, and Tailwind.`,
  alternates: { canonical: "/" },
};

const NAV = [
  ["How it works", "#how"],
  ["Content", "#content"],
  ["Pricing", "#pricing"],
  ["How it's built", "#built"],
  ["FAQ", "#faq"],
] as const;

const CLIENTS = ["Northwind Health", "Lumen Finance", "Atlas Outdoor", "Kite Robotics", "Meridian Legal", "Bloom & Co"];

const STEPS = [
  { icon: PenLine, title: "Order in two minutes", body: "Pick a format, set the length and tone, attach your brand voice. The price updates as you go, so there are no surprises." },
  { icon: LayoutDashboard, title: "Track every piece", body: "See each order move from writer to editor to your inbox, with due dates, a timeline and a direct line to the team." },
  { icon: CircleCheckBig, title: "Review and approve", body: "Read the draft in the portal, request a revision with notes, or approve it and download Markdown, HTML or text." },
];

const SHOWCASE = [
  { src: "/screens/dashboard.png", title: "Client dashboard", body: "Active orders, deadlines, words delivered and a live activity feed." },
  { src: "/screens/order.png", title: "Order detail", body: "Brief, production stepper, versioned deliverables and threaded messages." },
  { src: "/screens/admin-board.png", title: "Staff order board", body: "Drag orders across stages, assign writers and editors, deliver new versions." },
];

const BUILT = [
  { icon: ServerCog, title: "Next.js 16 App Router", body: "Server Components, Server Actions and Cache Components with streamed, instantly navigable pages. Route protection in proxy.ts." },
  { icon: Database, title: "Supabase Postgres", body: "15 tables in versioned SQL migrations, generated TypeScript types, and a single data-access layer that holds every business rule." },
  { icon: Lock, title: "Row Level Security", body: "Every table has RLS. The browser key is read-only: anonymous users see nothing and clients see only their own workspace." },
  { icon: KeyRound, title: "Server-side writes only", body: "Each mutation is a zod-validated, authorized Server Action that proves access through RLS before writing. Prices are always recomputed on the server." },
  { icon: Radio, title: "Realtime and auth", body: "Live notifications over Supabase Realtime. Password, magic-link and passwordless demo sign-in, with email confirmation and password reset." },
  { icon: TestTubes, title: "Tested against the real database", body: "Integration tests run the full order lifecycle and prove one tenant can't read or write another's data, through the app or the raw API." },
];

const FAQ = [
  ["Is this a real business?", `No. ${site.name} is a fictional content agency, built as a portfolio project to show a production-quality SaaS end to end. The demo runs on a real Supabase database filled with sample data.`],
  ["What can I do in the demo?", "Everything. As a client you can place orders, message the team, request revisions, approve work, manage brand voices and your team. As an admin you can triage the queue, assign writers, deliver drafts, manage clients, invoices and pricing."],
  ["Will I break anything?", "Go ahead and click around. The demo accounts only see sample data and can't change their email or password. The demo is shared, so you may spot other visitors' test orders, and an admin can reset it to fresh sample data in one click."],
  ["How is pricing calculated?", "Per word, by content type, with multipliers for writer tier and turnaround plus optional add-ons. The same pricing engine runs in the browser for the live quote and on the server, which recomputes every order so a tampered price is never trusted."],
  ["How is client data kept separate?", "Postgres Row Level Security on every table, read-only API keys in the browser, and server-side writes that check access first. Integration tests try to cross tenants and confirm every attempt fails."],
] as const;

const example = quote({ contentType: "seo_article", wordCount: 2000, quantity: 1, turnaround: "express", tier: "standard", addOns: ["seo_optimization"] });

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:shadow-pop">
        Skip to content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
          <Link href="/" aria-label={`${site.name} home`}>
            <Logo />
          </Link>
          <nav aria-label="Sections" className="hidden flex-1 items-center gap-6 text-[13px] text-muted-foreground md:flex">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="transition hover:text-foreground">
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <a href="#demo">Live demo</a>
            </Button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-40 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
          <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 text-center sm:px-8 sm:pt-24">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground shadow-card">
              <span className="size-1.5 rounded-full bg-primary" /> A full-stack SaaS portfolio project by {site.author}
            </p>
            <h1 className="mx-auto mt-6 max-w-3xl text-[40px] font-semibold leading-[1.05] tracking-tight sm:text-[56px]">
              Order, track and approve your content <span className="text-primary">in one place.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
              {site.name} is a client portal for a content-writing studio. Clients order blog posts, SEO articles and landing pages with live per-word pricing, follow
              each piece through production, and approve drafts. Staff run the whole pipeline from an admin area.
            </p>
            <div id="demo" className="mt-8 flex scroll-mt-24 flex-col items-center gap-3">
              <DemoButtons className="justify-center" />
              <p className="text-xs text-muted-foreground">No sign-up. One click signs you into a demo account filled with sample data.</p>
            </div>

            <div className="relative mx-auto mt-14 max-w-5xl">
              <div className="rounded-xl border border-border bg-card p-1.5 shadow-pop">
                <Image
                  src="/screens/dashboard.png"
                  alt={`${site.name} client dashboard showing active orders, deadlines and words delivered`}
                  width={1783}
                  height={1035}
                  preload
                  sizes="(min-width: 1024px) 1024px, 100vw"
                  className="rounded-lg border border-border"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Social proof (fictional sample clients) */}
        <section aria-label="Sample clients" className="border-y border-border bg-muted/40">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-5 py-6 sm:px-8">
            <span className="text-xs uppercase tracking-[0.16em] text-subtle-foreground">Sample clients in the demo</span>
            {CLIENTS.map((c) => (
              <span key={c} className="text-[15px] font-semibold tracking-tight text-muted-foreground">
                {c}
              </span>
            ))}
          </div>
        </section>

        {/* How it works */}
        <Section id="how" eyebrow="How it works" title="From brief to published, without the email chains">
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-lg border border-border bg-card p-6 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="inline-flex size-10 items-center justify-center rounded-md border border-border bg-card shadow-card">
                    <s.icon className="size-[18px]" />
                  </span>
                  <span className="text-xs font-medium tabular-nums text-subtle-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-[15px] font-semibold">{s.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* Content types */}
        <Section id="content" eyebrow="Content" title="Eight formats, priced per word" muted>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CONTENT_TYPES.map((c) => {
              const Icon = CONTENT_ICONS[c.id];
              return (
                <li key={c.id} className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-card">
                  <span className="inline-flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
                    <Icon className="size-[18px]" />
                  </span>
                  <h3 className="mt-4 text-[14px] font-semibold">{c.label}</h3>
                  <p className="mt-1 flex-1 text-[13px] leading-relaxed text-muted-foreground">{c.description}</p>
                  <p className="mt-4 text-[13px]">
                    <span className="font-semibold tabular-nums">${(c.rateCents / 100).toFixed(2)}</span>
                    <span className="text-muted-foreground"> / word</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </Section>

        {/* Product showcase */}
        <Section id="product" eyebrow="The product" title="Built like a real SaaS, for both sides of the work">
          <div className="grid gap-6 lg:grid-cols-3">
            {SHOWCASE.map((s) => (
              <figure key={s.src} className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
                <div className="border-b border-border bg-muted/40 p-2">
                  <Image src={s.src} alt={`${s.title} screenshot`} width={1783} height={1035} sizes="(min-width: 1024px) 360px, 100vw" className="rounded-md border border-border" />
                </div>
                <figcaption className="p-5">
                  <p className="text-[14px] font-semibold">{s.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{s.body}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          <ul className="mt-8 grid gap-x-8 gap-y-3 text-[13px] text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
            {[
              [MessagesSquare, "Order messaging with live notifications"],
              [FileCheck2, "Versioned deliverables and revisions"],
              [Send, "Team invites and roles"],
              [ShieldCheck, "Dark mode, keyboard shortcuts, accessible UI"],
            ].map(([Icon, label]) => {
              const I = Icon as typeof Send;
              return (
                <li key={label as string} className="flex items-center gap-2">
                  <I className="size-4 shrink-0 text-foreground" /> {label as string}
                </li>
              );
            })}
          </ul>
        </Section>

        {/* Pricing */}
        <Section id="pricing" eyebrow="Pricing" title="Transparent pricing that updates as you order" muted>
          <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
            <div className="grid gap-4 sm:grid-cols-2">
              <PriceCard
                title="Turnaround"
                rows={Object.values(TURNAROUNDS).map((t) => [t.label, t.hint, t.multiplier === 1 ? "Included" : `+${Math.round((t.multiplier - 1) * 100)}%`])}
              />
              <PriceCard
                title="Writer tier"
                rows={Object.values(TIERS).map((t) => [t.label, t.hint, t.multiplier === 1 ? "Included" : `+${Math.round((t.multiplier - 1) * 100)}%`])}
              />
              <div className="sm:col-span-2">
                <PriceCard
                  title="Add-ons"
                  rows={Object.values(ADD_ONS).map((a) => [a.label, a.hint, a.perWordCents ? `+$${(a.perWordCents / 100).toFixed(2)}/word` : formatCurrency(a.flatCents ?? 0)])}
                />
              </div>
            </div>
            <div className="rounded-lg border border-border bg-card p-6 shadow-card">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-subtle-foreground">Example quote</p>
              <p className="mt-2 text-[15px] font-semibold">2,000-word SEO article, express, with SEO optimization</p>
              <ul className="mt-5 divide-y divide-border text-[13px]">
                {example.lines.map((l) => (
                  <li key={l.label} className="flex justify-between gap-4 py-2.5">
                    <span className="text-muted-foreground">{l.label}</span>
                    <span className="tabular-nums">{formatCurrency(l.cents)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-baseline justify-between border-t border-border pt-4">
                <span className="text-[13px] font-medium">Total</span>
                <span className="text-[26px] font-semibold tracking-tight tabular-nums">{formatCurrency(example.totalCents)}</span>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Calculated by the same <code className="rounded bg-muted px-1 py-0.5">quote()</code> function the order form and server use.
              </p>
            </div>
          </div>
        </Section>

        {/* How it's built */}
        <section id="built" className="scroll-mt-16 bg-rail text-white">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">How it&apos;s built</p>
            <h2 className="mt-3 max-w-2xl text-[30px] font-semibold leading-tight tracking-tight sm:text-[36px]">
              Production patterns, not a prototype.
            </h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/60">
              Next.js 16, React 19, TypeScript, Tailwind CSS v4, Radix UI and Supabase. Every feature works against a real database with real authorization.
            </p>

            {/* Security model */}
            <div className="mt-10 grid gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-5 text-[13px] md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
              <Flow title="Browser" body="Publishable key, read-only. RLS decides every row it can see." />
              <ArrowRight className="mx-auto hidden size-4 text-white/40 md:block" />
              <Flow title="Server Action" body="zod validation, role guard, RLS read to prove access, server-side pricing." accent />
              <ArrowRight className="mx-auto hidden size-4 text-white/40 md:block" />
              <Flow title="Postgres" body="Secret key writes, conditional status updates, events and notifications." />
            </div>

            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BUILT.map((b) => (
                <li key={b.title} className="rounded-lg border border-white/10 bg-white/[0.03] p-5">
                  <b.icon className="size-5 text-primary" />
                  <h3 className="mt-4 text-[14px] font-semibold">{b.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-white/60">{b.body}</p>
                </li>
              ))}
            </ul>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <DemoButtons dark />
              {site.repoUrl && (
                <Button asChild size="lg" className="border-white/15 bg-transparent text-white hover:bg-white/10">
                  <a href={site.repoUrl} target="_blank" rel="noreferrer">
                    View the source <ArrowRight />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <Section id="faq" eyebrow="FAQ" title="Questions">
          <div className="mx-auto max-w-3xl divide-y divide-border rounded-lg border border-border bg-card shadow-card">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-medium">
                  {q}
                  <span className="text-lg leading-none text-muted-foreground transition group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </Section>

        {/* CTA */}
        <section className="px-5 pb-20 sm:px-8">
          <div className="mx-auto max-w-6xl rounded-xl border border-border bg-card px-6 py-12 text-center shadow-card sm:py-16">
            <h2 className="text-[28px] font-semibold tracking-tight sm:text-[32px]">See it working in one click</h2>
            <p className="mx-auto mt-3 max-w-xl text-[14px] text-muted-foreground">
              Explore both sides of the product: place an order as a client, then deliver it as an admin.
            </p>
            <DemoButtons className="mt-7 justify-center" />
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-muted-foreground sm:flex-row sm:px-8">
          <div className="flex items-center gap-3">
            <Logo mark={20} className="text-foreground" />
            <span>
              © {site.year} · Designed and built by <span className="font-medium text-foreground">{site.author}</span>
            </span>
          </div>
          <nav aria-label="Footer" className="flex gap-5">
            <Link href="/sign-in" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/legal/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link href="/legal/terms" className="hover:text-foreground">
              Terms
            </Link>
            {site.repoUrl && (
              <a href={site.repoUrl} target="_blank" rel="noreferrer" className="hover:text-foreground">
                GitHub
              </a>
            )}
          </nav>
        </div>
      </footer>

      <script
        type="application/ld+json"
        // Static, trusted content: structured data for search engines.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: site.name,
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            description: site.description,
            url: site.url,
            author: { "@type": "Person", name: site.author },
          }).replace(/</g, "\\u003c"),
        }}
      />
    </div>
  );
}

function Section({ id, eyebrow, title, muted, children }: { id: string; eyebrow: string; title: string; muted?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} className={`scroll-mt-16 ${muted ? "border-y border-border bg-muted/40" : ""}`}>
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
        <h2 className="mt-3 max-w-2xl text-[30px] font-semibold leading-tight tracking-tight sm:text-[36px]">{title}</h2>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function PriceCard({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <div className="h-full rounded-lg border border-border bg-card p-5 shadow-card">
      <p className="text-[14px] font-semibold">{title}</p>
      <ul className="mt-3 flex flex-col gap-3">
        {rows.map(([label, hint, value]) => (
          <li key={label} className="flex items-start justify-between gap-3 text-[13px]">
            <span>
              <span className="flex items-center gap-1.5 font-medium">
                <Check className="size-3.5 text-primary" /> {label}
              </span>
              <span className="mt-0.5 block pl-5 text-xs text-muted-foreground">{hint}</span>
            </span>
            <span className="shrink-0 tabular-nums text-muted-foreground">{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Flow({ title, body, accent }: { title: string; body: string; accent?: boolean }) {
  return (
    <div className={`rounded-lg border p-4 ${accent ? "border-primary/40 bg-primary/10" : "border-white/10 bg-white/[0.03]"}`}>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-white/60">{body}</p>
    </div>
  );
}
