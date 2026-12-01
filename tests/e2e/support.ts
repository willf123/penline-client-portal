import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page } from "@playwright/test";

export const env = parseEnv(readFileSync(".env.local", "utf8")) as Record<string, string | undefined>;

export function adminDb() {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error("Supabase env missing: fill .env.local");
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** The throwaway account global-setup created. */
export const account = () => ({ email: process.env.E2E_EMAIL!, password: process.env.E2E_PASSWORD! });

/** WCAG 2.1 A/AA scan; fails on serious or critical violations. */
export async function expectAccessible(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const detail = (n: (typeof result.violations)[number]["nodes"][number]) => {
    const d = n.any[0]?.data as { fgColor?: string; bgColor?: string; contrastRatio?: number } | undefined;
    const colors = d?.fgColor ? ` [${d.fgColor} on ${d.bgColor} = ${d.contrastRatio}:1]` : "";
    return `${n.target.join(" ")} «${n.html.replace(/\s+/g, " ").slice(0, 80)}»${colors}`;
  };
  const bad = result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .flatMap((v) => v.nodes.slice(0, 6).map((n) => `${v.id}: ${detail(n)}`));
  expect(bad, `accessibility violations on ${page.url()}`).toEqual([]);
}

/** Collects console errors and uncaught exceptions; call the returned function to assert none happened. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return () => expect(errors, `console errors on ${page.url()}`).toEqual([]);
}

export async function signIn(page: Page, email = account().email, password = account().password) {
  await page.goto("/sign-in");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: /^sign in$/i }).click();
}
