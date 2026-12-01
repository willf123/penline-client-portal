/**
 * Brand configuration. Placeholder name — change it here and it updates everywhere.
 */
export const site = {
  name: "Penline",
  tagline: "Content, written and delivered.",
  description:
    "The client portal for ordering, tracking and approving professionally written content — blog posts, SEO articles, landing pages and more.",
  supportEmail: "support@example.com",
  author: "William Fiore",
  /** Public source repo, shown on the landing page once set (e.g. "https://github.com/<you>/<repo>"). */
  repoUrl: "https://github.com/willf123/penline-client-portal",
  /** Absolute production URL, used for metadata, sitemap and OG tags. */
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  year: 2026,
} as const;
