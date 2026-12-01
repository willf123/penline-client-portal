import { expect, test } from "@playwright/test";
import { expectAccessible, watchErrors } from "./support";

test("landing page renders, is accessible and sends security headers", async ({ page }) => {
  const noErrors = watchErrors(page);
  const res = await page.goto("/");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Order, track and approve");
  await expect(page.getByRole("button", { name: "Try it as a client" }).first()).toBeVisible();

  const h = res!.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["strict-transport-security"]).toContain("max-age=");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();

  await expectAccessible(page);
  noErrors();
});

test("landing and auth pages are accessible in dark mode too", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark")); // next-themes storage key
  for (const path of ["/", "/sign-in"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expectAccessible(page);
  }
});

test("SEO files are served", async ({ request }) => {
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect(await (await request.get("/sitemap.xml")).text()).toContain("<urlset");
  const og = await request.get("/opengraph-image");
  expect(og.headers()["content-type"]).toContain("image/png");
});

test("signed-out visitors are sent to sign-in, with a safe return path", async ({ page }) => {
  await page.goto("/orders");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Forders/);
  await page.goto("/admin/clients");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fadmin%2Fclients/);
  await expectAccessible(page);
});

test("API routes reject anonymous requests", async ({ request }) => {
  for (const path of ["/api/orders/export", "/api/content/export", "/api/invoices/00000000-0000-0000-0000-000000000000"]) {
    expect((await request.get(path)).status(), path).toBe(401);
  }
});

test("auth pages are accessible", async ({ page }) => {
  for (const path of ["/sign-up", "/forgot-password"]) {
    await page.goto(path);
    await expectAccessible(page);
  }
});
