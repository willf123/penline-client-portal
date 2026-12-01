import { expect, test, type Page } from "@playwright/test";
import { account, expectAccessible, signIn, watchErrors } from "./support";

/** One client account walks the main flow: sign in → order → message → cancel → sign out. */
test.describe.configure({ mode: "serial" });

let page: Page;
let orderUrl = "";
const title = `E2E order ${Date.now()}`;

test.beforeAll(async ({ browser }) => {
  page = await (await browser.newContext()).newPage(); // axe needs a page from an explicit context
});
test.afterAll(async () => page.context().close());

test("a wrong password shows an error and no session", async () => {
  await signIn(page, account().email, "definitely-not-the-password-1");
  await expect(page.getByText("Incorrect email or password")).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in/);
});

test("signs in to the dashboard", async () => {
  const noErrors = watchErrors(page);
  await signIn(page);
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expectAccessible(page);
  noErrors();
});

test("places an order through the wizard", async () => {
  await page.goto("/orders/new");
  await page.getByRole("radio", { name: /SEO article/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.locator("#title").fill(title);
  await page.locator("#brief").fill("Cover onboarding rituals for remote teams with concrete examples and a clear CTA.");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("checkbox").check();
  await expectAccessible(page);
  await page.getByRole("button", { name: /Place order/ }).click();

  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
  orderUrl = page.url();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Order #\d+/);
  await expect(page.getByText(title).first()).toBeVisible();
  await expect(page.getByText("Submitted").first()).toBeVisible();
});

test("messages the writer", async () => {
  const box = page.getByLabel("Write a message");
  const send = page.getByRole("button", { name: "Send" });
  // The page may still be hydrating after navigation; hydration resets the controlled textarea, so refill until it sticks.
  await expect(async () => {
    await box.fill("Please lean on examples from fully remote companies.");
    await expect(send).toBeEnabled({ timeout: 1_000 });
  }).toPass();
  // Wait for the Server Action to finish before reloading (a reload would abort it).
  await Promise.all([page.waitForResponse((r) => r.request().method() === "POST" && r.status() === 200), send.click()]);
  await expect(page.getByText("Please lean on examples from fully remote companies.")).toBeVisible();
  await page.reload(); // persisted, not just optimistic
  await expect(page.getByText("Please lean on examples from fully remote companies.")).toBeVisible();
});

test("cancels the order", async () => {
  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Cancel order" }).click();
  await page.getByRole("dialog", { name: "Cancel this order?" }).getByRole("button", { name: "Cancel order" }).click();
  await expect(page.getByText("Cancelled").first()).toBeVisible();
});

test("the order shows up in the orders list", async () => {
  await page.goto("/orders");
  await expect(page.getByText(title)).toBeVisible();
  await expectAccessible(page);
});

test("a client can't open the staff area", async () => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard/);
});

test("signs out, and protected pages are closed again", async () => {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto(orderUrl);
  await expect(page).toHaveURL(/\/sign-in\?next=/);
});
