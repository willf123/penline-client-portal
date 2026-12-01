import type { AddOnId, ContentTypeId, OrderStatus, Priority, QualityTier, Turnaround } from "./types";

export interface ContentTypeDef {
  id: ContentTypeId;
  label: string;
  description: string;
  /** Price per word in cents (fractional cents allowed). */
  rateCents: number;
  defaultWords: number;
  minWords: number;
  maxWords: number;
  presets: number[];
}

export const CONTENT_TYPES: ContentTypeDef[] = [
  {
    id: "blog_post",
    label: "Blog post",
    description: "Engaging, on-brand articles for your blog.",
    rateCents: 12,
    defaultWords: 1200,
    minWords: 300,
    maxWords: 5000,
    presets: [800, 1200, 1800, 2500],
  },
  {
    id: "seo_article",
    label: "SEO article",
    description: "Keyword-researched long-form built to rank.",
    rateCents: 15,
    defaultWords: 2000,
    minWords: 800,
    maxWords: 6000,
    presets: [1500, 2000, 3000, 4000],
  },
  {
    id: "landing_page",
    label: "Landing page",
    description: "Conversion-focused copy for a single page.",
    rateCents: 25,
    defaultWords: 800,
    minWords: 300,
    maxWords: 2500,
    presets: [500, 800, 1200, 1800],
  },
  {
    id: "email_sequence",
    label: "Email sequence",
    description: "Nurture, onboarding or launch email flows.",
    rateCents: 20,
    defaultWords: 1500,
    minWords: 300,
    maxWords: 5000,
    presets: [750, 1500, 2500, 3500],
  },
  {
    id: "product_descriptions",
    label: "Product descriptions",
    description: "Persuasive, scannable product copy.",
    rateCents: 10,
    defaultWords: 150,
    minWords: 50,
    maxWords: 600,
    presets: [100, 150, 250, 400],
  },
  {
    id: "social_posts",
    label: "Social posts",
    description: "Platform-native posts for LinkedIn, X and more.",
    rateCents: 18,
    defaultWords: 120,
    minWords: 30,
    maxWords: 400,
    presets: [60, 120, 200, 300],
  },
  {
    id: "whitepaper",
    label: "Whitepaper",
    description: "Authoritative, research-backed thought leadership.",
    rateCents: 30,
    defaultWords: 4000,
    minWords: 2000,
    maxWords: 10000,
    presets: [3000, 4000, 6000, 8000],
  },
  {
    id: "case_study",
    label: "Case study",
    description: "Customer success stories that sell.",
    rateCents: 22,
    defaultWords: 1200,
    minWords: 600,
    maxWords: 3000,
    presets: [800, 1200, 1600, 2200],
  },
];

export const contentType = (id: ContentTypeId) => CONTENT_TYPES.find((c) => c.id === id)!;

export const TURNAROUNDS: Record<Turnaround, { label: string; days: number; multiplier: number; hint: string }> = {
  standard: { label: "Standard", days: 7, multiplier: 1, hint: "7 business days" },
  express: { label: "Express", days: 3, multiplier: 1.25, hint: "3 business days" },
  rush: { label: "Rush", days: 2, multiplier: 1.5, hint: "48 hours" },
};

export const TIERS: Record<QualityTier, { label: string; multiplier: number; hint: string }> = {
  standard: { label: "Professional", multiplier: 1, hint: "Experienced writers, one editorial pass" },
  premium: { label: "Expert", multiplier: 1.35, hint: "Subject-matter experts, two editorial passes" },
};

export const ADD_ONS: Record<AddOnId, { label: string; hint: string; perWordCents?: number; flatCents?: number }> = {
  seo_optimization: { label: "SEO optimization", hint: "Keyword mapping, headings & internal links", perWordCents: 2 },
  meta_description: { label: "Meta title & description", hint: "Per piece", flatCents: 1000 },
  image_sourcing: { label: "Image sourcing", hint: "3 licensed images per piece", flatCents: 1500 },
  cms_upload: { label: "CMS upload & formatting", hint: "WordPress, Webflow, Shopify…", flatCents: 1200 },
};

export const PRIORITIES: Record<Priority, string> = { low: "Low", normal: "Normal", high: "High" };

export type StatusTone = "neutral" | "info" | "violet" | "warning" | "success" | "primary" | "danger";

export const STATUSES: Record<OrderStatus, { label: string; tone: StatusTone; step: number; progress: number }> = {
  draft: { label: "Draft", tone: "neutral", step: 0, progress: 0 },
  submitted: { label: "Submitted", tone: "neutral", step: 1, progress: 10 },
  in_progress: { label: "Writing", tone: "info", step: 2, progress: 45 },
  in_review: { label: "Editing", tone: "violet", step: 3, progress: 75 },
  delivered: { label: "Ready for review", tone: "primary", step: 4, progress: 95 },
  revision_requested: { label: "Revision", tone: "warning", step: 3, progress: 80 },
  completed: { label: "Completed", tone: "success", step: 5, progress: 100 },
  on_hold: { label: "On hold", tone: "neutral", step: 1, progress: 20 },
  cancelled: { label: "Cancelled", tone: "danger", step: 0, progress: 0 },
};

/** Pipeline stages shown on the dashboard / kanban, in order. */
export const PIPELINE: OrderStatus[] = ["submitted", "in_progress", "in_review", "delivered", "completed"];

export const LIFECYCLE_STEPS = ["Submitted", "Writing", "Editing", "Review", "Completed"] as const;

export const TONES = ["Professional", "Friendly", "Conversational", "Authoritative", "Playful", "Technical", "Inspirational"];
