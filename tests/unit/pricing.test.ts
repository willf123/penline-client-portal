import { describe, expect, it } from "vitest";
import { estimateDueDate, quote } from "@/lib/pricing";

const base = { contentType: "blog_post", wordCount: 1000, quantity: 1, turnaround: "standard", tier: "standard", addOns: [] } as const;

describe("quote()", () => {
  it("charges the per-word rate", () => {
    expect(quote({ ...base, addOns: [] }).totalCents).toBe(12_000); // 1000 × $0.12
  });

  it("multiplies words by quantity", () => {
    const q = quote({ ...base, quantity: 3, addOns: [] });
    expect(q.totalWords).toBe(3000);
    expect(q.totalCents).toBe(36_000);
  });

  it("applies tier and turnaround as surcharges on the base", () => {
    const q = quote({ ...base, tier: "premium", turnaround: "rush", addOns: [] });
    // base 12,000 + 35% (4,200) + 50% (6,000)
    expect(q.totalCents).toBe(22_200);
    expect(q.lines).toHaveLength(3);
  });

  it("prices per-word and flat add-ons", () => {
    const q = quote({ ...base, quantity: 2, addOns: ["seo_optimization", "meta_description"] });
    // base 24,000 + SEO 2¢ × 2,000 (4,000) + meta $10 × 2 (2,000)
    expect(q.totalCents).toBe(30_000);
  });

  it("uses override rates when provided", () => {
    expect(quote({ ...base, addOns: [] }, { blog_post: 20 }).totalCents).toBe(20_000);
  });

  it("never returns negative or fractional cents", () => {
    const q = quote({ ...base, wordCount: 333.7, quantity: 0, addOns: [] });
    expect(Number.isInteger(q.totalCents)).toBe(true);
    expect(q.totalCents).toBeGreaterThanOrEqual(0);
  });
});

describe("estimateDueDate()", () => {
  it("skips weekends", () => {
    const friday = new Date("2026-12-04T12:00:00Z");
    const due = estimateDueDate("rush", friday); // 2 business days → Tuesday
    expect(due.getUTCDay()).toBe(2);
  });
});
