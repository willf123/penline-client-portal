import Link from "next/link";
import { FileCheck2, Star } from "lucide-react";
import { Logo } from "@/components/app/logo";
import { site } from "@/lib/site";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="self-start" aria-label={`${site.name} home`}>
          <Logo />
        </Link>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            © {site.year} {site.name}. Built by {site.author}.
          </span>
          <span className="flex gap-4">
            <a href="/legal/privacy" className="hover:text-foreground">
              Privacy
            </a>
            <a href="/legal/terms" className="hover:text-foreground">
              Terms
            </a>
          </span>
        </footer>
      </div>

      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-rail p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[520px] rounded-full bg-primary/25 blur-[120px]" />
        <div className="relative max-w-lg">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">Client portal</p>
          <h2 className="mt-4 text-[40px] font-semibold leading-[1.08] tracking-tight">
            Order, track and approve your content — <span className="text-primary">in one place.</span>
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/60">
            Blog posts, SEO articles, landing pages and more, written by vetted professionals and delivered on schedule.
          </p>
        </div>

        {/* Product preview */}
        <div className="relative mt-auto">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
            <div className="grid grid-cols-3 gap-3">
              {[
                ["Active orders", "13"],
                ["Words · Nov", "34,800"],
                ["On time", "98%"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[11px] text-white/50">{k}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-lg bg-white p-3.5 text-neutral-950 shadow-pop">
              <span className="inline-flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
                <FileCheck2 className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">The 2027 Guide to Remote Team Rituals</p>
                <p className="text-xs text-neutral-500">Blog post · 1,437 words · Ready for review</p>
              </div>
              <span className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground">Review</span>
            </div>
          </div>

          <figure className="mt-8">
            <div className="flex gap-0.5 text-primary">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-4 fill-current" />
              ))}
            </div>
            <blockquote className="mt-3 text-[15px] leading-relaxed text-white/80">
              “We replaced three freelancers and a spreadsheet. Ordering takes two minutes and I always know exactly where every piece is.”
            </blockquote>
            <figcaption className="mt-3 text-[13px] text-white/50">Head of Content, B2B SaaS agency</figcaption>
          </figure>
        </div>
      </aside>
    </div>
  );
}
