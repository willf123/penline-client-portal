import { describe, expect, it } from "vitest";
import { orderSchema } from "@/lib/validation/order";
import { clientSchema, profileSchema, ratesSchema } from "@/lib/validation/forms";
import { resetSchema, signUpSchema } from "@/lib/validation/auth";

const validOrder = {
  contentType: "blog_post",
  title: "A great title",
  keywords: ["seo"],
  wordCount: 1200,
  quantity: 1,
  tone: "Professional",
  audience: "",
  brief: "Write a helpful, practical guide for marketers.",
  references: "",
  turnaround: "standard",
  tier: "standard",
  addOns: [],
  priority: "normal",
  acceptTerms: true,
};

describe("orderSchema", () => {
  it("accepts a valid order", () => {
    expect(orderSchema.safeParse(validOrder).success).toBe(true);
  });
  it("rejects unknown content types and add-ons", () => {
    expect(orderSchema.safeParse({ ...validOrder, contentType: "novel" }).success).toBe(false);
    expect(orderSchema.safeParse({ ...validOrder, addOns: ["free_money"] }).success).toBe(false);
  });
  it("requires accepting terms", () => {
    expect(orderSchema.safeParse({ ...validOrder, acceptTerms: false }).success).toBe(false);
  });
  it("bounds word count and quantity", () => {
    expect(orderSchema.safeParse({ ...validOrder, wordCount: 50_000 }).success).toBe(false);
    expect(orderSchema.safeParse({ ...validOrder, quantity: 0 }).success).toBe(false);
  });
  it("does not accept a client-supplied price", () => {
    const parsed = orderSchema.parse({ ...validOrder, priceCents: 1 });
    expect("priceCents" in parsed).toBe(false);
  });
});

describe("auth schemas", () => {
  it("enforces password strength", () => {
    expect(signUpSchema.safeParse({ name: "Al", company: "Co", email: "a@b.co", password: "short1" }).success).toBe(false);
    expect(signUpSchema.safeParse({ name: "Al", company: "Co", email: "a@b.co", password: "longenough123" }).success).toBe(true);
  });
  it("requires matching confirmation", () => {
    expect(resetSchema.safeParse({ password: "longenough123", confirm: "different123" }).success).toBe(false);
  });
});

describe("form schemas", () => {
  it("normalises email", () => {
    const p = profileSchema.parse({ firstName: "A", lastName: "B", email: "  Alex@Example.COM ", phone: "", timezone: "UTC" });
    expect(p.email).toBe("alex@example.com");
  });
  it("requires a name or company for clients", () => {
    expect(clientSchema.safeParse({ firstName: "Only" }).success).toBe(false);
    expect(clientSchema.safeParse({ companyName: "Acme" }).success).toBe(true);
  });
  it("bounds per-word rates", () => {
    expect(ratesSchema.safeParse({ blog_post: 0 }).success).toBe(false);
    expect(ratesSchema.safeParse({ blog_post: 12 }).success).toBe(true);
  });
});
