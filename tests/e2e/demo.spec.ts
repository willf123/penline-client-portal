import { expect, test } from "@playwright/test";
import { expectAccessible, watchErrors } from "./support";

/** The one-click demo from the landing page. Read-only, so the shared demo isn't changed. */

test("client demo opens a seeded workspace", async ({ page }) => {
  const noErrors = watchErrors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Try it as a client" }).first().click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
  await expect(page.getByText("Welcome back, Alex")).toBeVisible();
  await expectAccessible(page);

  await page.goto("/orders");
  await expect(page.getByRole("link", { name: /The 2027 Guide to Remote Team Rituals/ }).first()).toBeVisible();
  await expectAccessible(page);
  noErrors();
});

test("admin demo opens the staff area with sample data only", async ({ page }) => {
  const noErrors = watchErrors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Try it as an admin" }).first().click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  await expectAccessible(page);

  await page.goto("/admin/orders?view=board");
  await expect(page.getByText("Drag cards between columns")).toBeVisible();
  await expectAccessible(page);

  await page.goto("/admin/settings");
  await expect(page.getByRole("button", { name: "Reset demo data" })).toBeVisible();
  noErrors();
});
