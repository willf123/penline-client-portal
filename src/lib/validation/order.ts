import { z } from "zod";

export const contentTypeIds = [
  "blog_post",
  "seo_article",
  "landing_page",
  "email_sequence",
  "product_descriptions",
  "social_posts",
  "whitepaper",
  "case_study",
] as const;

export const orderSchema = z.object({
  contentType: z.enum(contentTypeIds, { message: "Choose a content type" }),
  title: z.string().trim().min(4, "Give your order a working title (4+ characters)").max(140, "Keep the title under 140 characters"),
  keywords: z.array(z.string().trim().min(1).max(60)).max(10, "Up to 10 keywords"),
  wordCount: z.number().int().min(30, "Too short").max(10000, "Contact us for pieces over 10,000 words"),
  quantity: z.number().int().min(1, "At least 1").max(100, "Up to 100 per order"),
  tone: z.string().min(1, "Pick a tone").max(40),
  audience: z.string().trim().max(200).optional().or(z.literal("")),
  brandProfileId: z.string().max(64).optional(),
  brief: z.string().trim().min(20, "Add a short brief (20+ characters) so your writer can nail it").max(5000),
  references: z.string().max(2000).optional().or(z.literal("")),
  turnaround: z.enum(["standard", "express", "rush"]),
  tier: z.enum(["standard", "premium"]),
  addOns: z.array(z.enum(["seo_optimization", "meta_description", "image_sourcing", "cms_upload"])),
  priority: z.enum(["low", "normal", "high"]),
  acceptTerms: z.literal(true, { message: "Please accept the terms to place your order" }),
});

export type OrderInput = z.infer<typeof orderSchema>;

export const orderSteps = [
  { id: "type", label: "Content type", fields: ["contentType"] },
  { id: "details", label: "Details", fields: ["title", "keywords", "wordCount", "quantity", "tone", "audience", "brandProfileId", "brief", "references"] },
  { id: "options", label: "Options", fields: ["turnaround", "tier", "addOns", "priority"] },
  { id: "review", label: "Review", fields: ["acceptTerms"] },
] as const satisfies ReadonlyArray<{ id: string; label: string; fields: ReadonlyArray<keyof OrderInput> }>;
