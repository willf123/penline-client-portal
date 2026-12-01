/**
 * End-to-end data-layer + RLS tests against the real Supabase project.
 *
 * - Two client accounts in different workspaces (A, B) and one staff account (S).
 * - The cookie-bound server client is swapped for a supabase-js client signed in
 *   as whichever user is "acting", so every query runs under real RLS.
 * - Also probes the public API directly with the publishable key (what an
 *   attacker with the browser bundle could do).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createClient as createSb, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

let acting: SupabaseClient<Database> | null = null;
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => acting }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const PUB = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const SECRET = process.env.SUPABASE_SECRET_KEY!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createSb<Database>(URL_, SECRET, opts);

const run = crypto.randomUUID().slice(0, 8);
const password = `Test-${crypto.randomUUID()}-9`;
const users: Record<"A" | "B" | "S", { email: string; id?: string; client?: SupabaseClient<Database> }> = {
  A: { email: `rls-a-${run}@example.com` },
  B: { email: `rls-b-${run}@example.com` },
  S: { email: `rls-s-${run}@example.com` },
};
const orgIds: string[] = [];
let staffRowId: string | undefined;

async function as(who: keyof typeof users) {
  acting = users[who].client!;
}

const orderInput = {
  contentType: "seo_article",
  title: `RLS test order ${run}`,
  keywords: [],
  wordCount: 2000,
  quantity: 1,
  tone: "Professional",
  audience: "",
  brief: "A brief that is long enough to pass validation.",
  references: "",
  turnaround: "express",
  tier: "standard",
  addOns: ["seo_optimization"],
  priority: "normal",
  acceptTerms: true,
} as const;

let data: typeof import("@/lib/data");
let clientActions: typeof import("@/lib/actions/client");
let adminActions: typeof import("@/lib/actions/admin");
let orderA = "";
let orderB = "";

beforeAll(async () => {
  if (!URL_ || !PUB || !SECRET) throw new Error("Supabase env missing: fill .env.local");
  for (const u of Object.values(users)) {
    const { data: created, error } = await admin.auth.admin.createUser({ email: u.email, password, email_confirm: true, user_metadata: { full_name: `Test ${u.email.slice(4, 5).toUpperCase()}` } });
    if (error) throw error;
    u.id = created.user.id;
    const c = createSb<Database>(URL_, PUB, opts);
    const { error: e2 } = await c.auth.signInWithPassword({ email: u.email, password });
    if (e2) throw e2;
    u.client = c;
  }
  const staff = await admin.from("staff_members").insert({ email: users.S.email, name: "Test Staff", role: "admin", user_id: users.S.id }).select("id").single();
  if (staff.error) throw staff.error;
  staffRowId = staff.data.id;

  data = await import("@/lib/data");
  clientActions = await import("@/lib/actions/client");
  adminActions = await import("@/lib/actions/admin");

  for (const who of ["A", "B"] as const) {
    await as(who);
    const ws = await clientActions.createWorkspaceAction({ name: `RLS ${who} ${run}`, website: "", industry: "other", invites: [] });
    if (!ws.ok) throw new Error(ws.error);
    orgIds.push(ws.data.orgId);
  }
});

afterAll(async () => {
  if (orgIds.length) await admin.from("organizations").delete().in("id", orgIds);
  if (staffRowId) await admin.from("staff_members").delete().eq("id", staffRowId);
  for (const u of Object.values(users)) if (u.id) await admin.auth.admin.deleteUser(u.id);
});

describe("orders through the data layer", () => {
  it("creates an order with a server-computed price (client price ignored)", async () => {
    const { quote } = await import("@/lib/pricing");
    await as("A");
    const res = await clientActions.createOrderAction({ ...orderInput, priceCents: 1 });
    if (!res.ok) throw new Error(res.error);
    orderA = res.data.id;
    const got = await data.getClientOrder(orderA);
    expect(got?.order.status).toBe("submitted");
    expect(got?.order.priceCents).toBe(quote(orderInput, await data.getRates()).totalCents);
    expect(got?.events[0].message).toBe("Order placed");

    await as("B");
    const resB = await clientActions.createOrderAction(orderInput);
    if (!resB.ok) throw new Error(resB.error);
    orderB = resB.data.id;
  });

  it("rejects invalid input with field errors", async () => {
    await as("A");
    const res = await clientActions.createOrderAction({ ...orderInput, title: "x" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fieldErrors?.title).toBeTruthy();
  });

  it("runs submit → assign → deliver → revision → deliver → approve", async () => {
    await as("A");
    expect((await clientActions.approveOrderAction(orderA)).ok).toBe(false); // not delivered yet

    await as("S");
    expect((await adminActions.adminUpdateOrderAction({ orderId: orderA, status: "in_progress", writerId: staffRowId })).ok).toBe(true);
    expect((await adminActions.deliverOrderAction({ orderId: orderA, title: "v1", body: "word ".repeat(60), note: "" })).ok).toBe(true);

    await as("A");
    expect((await data.getClientOrder(orderA))?.order.status).toBe("delivered");
    expect((await clientActions.requestRevisionAction({ orderId: orderA, notes: "Please shorten the intro section." })).ok).toBe(true);

    await as("S");
    expect((await adminActions.deliverOrderAction({ orderId: orderA, title: "v2", body: "word ".repeat(80), note: "Fixed" })).ok).toBe(true);

    await as("A");
    const v2 = await data.getClientOrder(orderA);
    expect(v2?.deliverables.map((d) => d.version)).toEqual([2, 1]);
    expect(v2?.revisions.every((r) => r.status === "resolved")).toBe(true);
    expect(v2?.writer?.name).toBe("Test Staff"); // client can see the writer assigned to their order
    expect((await clientActions.approveOrderAction(orderA)).ok).toBe(true);
    const done = await data.getClientOrder(orderA);
    expect(done?.order.status).toBe("completed");
    expect(done?.order.progress).toBe(100);

    const notes = await data.listNotifications();
    expect(notes.some((n) => n.kind === "delivery")).toBe(true);
  });

  it("comments flow both ways with notifications", async () => {
    await as("A");
    expect((await clientActions.addCommentAction({ orderId: orderA, body: "Looks great, thanks!" })).ok).toBe(true);
    await as("S");
    expect((await adminActions.staffCommentAction({ orderId: orderA, body: "Glad you like it." })).ok).toBe(true);
    expect((await data.listNotifications("staff")).some((n) => n.title.includes("Client message"))).toBe(true);
  });
});

describe("tenant isolation (data layer)", () => {
  it("hides other workspaces' orders", async () => {
    await as("B");
    expect(await data.getClientOrder(orderA)).toBeNull();
    expect(await data.getOrder(orderA)).toBeNull();
    expect((await data.listOrders()).map((o) => o.id)).toEqual([orderB]);
    expect((await data.listAllOrders()).map((o) => o.id)).toEqual([orderB]); // "admin" read is still RLS-scoped
  });

  it("blocks mutations on other workspaces' orders", async () => {
    await as("B");
    for (const res of [
      await clientActions.cancelOrderAction(orderA),
      await clientActions.duplicateOrderAction(orderA),
      await clientActions.addCommentAction({ orderId: orderA, body: "hi there" }),
      await clientActions.requestRevisionAction({ orderId: orderA, notes: "Please change everything here." }),
    ]) {
      expect(res.ok).toBe(false);
    }
  });

  it("blocks staff actions for non-staff", async () => {
    await as("A");
    const res = await adminActions.adminSetStatusAction(orderB, "completed");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/staff/i);
    expect((await adminActions.loadSampleDataAction()).ok).toBe(false);
  });

  it("only cancels orders that haven't started", async () => {
    await as("B");
    expect((await clientActions.cancelOrderAction(orderB)).ok).toBe(true);
    await as("A");
    expect((await clientActions.cancelOrderAction(orderA)).ok).toBe(false); // completed
  });

  it("staff see every workspace", async () => {
    await as("S");
    const ids = (await data.listAllOrders()).map((o) => o.id);
    expect(ids).toEqual(expect.arrayContaining([orderA, orderB]));
  });
});

describe("public demo admin isolation", () => {
  it("the demo admin is staff but sees only sample data", async () => {
    // Sign in as the demo admin the same way the landing page does: a server-minted one-time token.
    const { demoLoginToken } = await import("@/lib/data/demo-accounts");
    const token = await demoLoginToken("admin");
    const demo = createSb<Database>(URL_, PUB, opts);
    const { error } = await demo.auth.verifyOtp({ token_hash: token, type: "magiclink" });
    expect(error).toBeNull();

    // Real (non-sample) workspaces, their orders, real staff and real people stay invisible.
    expect((await demo.from("organizations").select("id").in("id", orgIds)).data).toEqual([]);
    expect((await demo.from("orders").select("id").in("id", [orderA, orderB])).data).toEqual([]);
    expect((await demo.from("staff_members").select("id").eq("email", users.S.email)).data).toEqual([]);
    expect((await demo.from("profiles").select("id").in("id", [users.A.id!, users.B.id!, users.S.id!])).data).toEqual([]);

    // ...but it can see the sample workspaces.
    const sample = await demo.from("organizations").select("is_demo").limit(50);
    expect((sample.data ?? []).length).toBeGreaterThan(0);
    expect((sample.data ?? []).every((o) => o.is_demo)).toBe(true);
  });
});

describe("public API with the browser key (direct access)", () => {
  it("anonymous users read nothing", async () => {
    const anon = createSb<Database>(URL_, PUB, opts);
    for (const t of ["orders", "organizations", "profiles", "notifications", "app_settings"] as const) {
      const { data: rows } = await anon.from(t).select("*").limit(5);
      expect(rows ?? []).toEqual([]);
    }
  });

  it("a signed-in client can't read another tenant's rows", async () => {
    const b = users.B.client!;
    expect((await b.from("orders").select("id").eq("id", orderA)).data).toEqual([]);
    expect((await b.from("deliverables").select("id").eq("order_id", orderA)).data).toEqual([]);
    expect((await b.from("comments").select("id").eq("order_id", orderA)).data).toEqual([]);
    expect((await b.from("organizations").select("id").eq("id", orgIds[0])).data).toEqual([]);
    expect((await b.from("profiles").select("id").eq("id", users.A.id!)).data).toEqual([]);
    expect((await b.from("staff_members").select("id")).data).toEqual([]);
  });

  it("a signed-in client can't write anything directly", async () => {
    const a = users.A.client!;
    const ins = await a.from("orders").insert({ org_id: orgIds[0], title: "hack", content_type: "blog_post", word_count: 1, turnaround: "rush", tier: "standard", price_cents: 0, due_at: new Date().toISOString() });
    expect(ins.error).not.toBeNull();
    const upd = await a.from("orders").update({ price_cents: 0 }).eq("id", orderA).select("id");
    expect(upd.error !== null || (upd.data ?? []).length === 0).toBe(true);
    const bal = await a.from("organizations").update({ balance_cents: 99_999_999 }).eq("id", orgIds[0]).select("id");
    expect(bal.error !== null || (bal.data ?? []).length === 0).toBe(true);
    const staff = await a.from("staff_members").insert({ email: `x-${run}@example.com`, name: "x", role: "admin", user_id: users.A.id });
    expect(staff.error).not.toBeNull();
    const mem = await a.from("memberships").insert({ org_id: orgIds[1], user_id: users.A.id!, role: "owner" });
    expect(mem.error).not.toBeNull();
    const del = await a.from("orders").delete().eq("id", orderA).select("id");
    expect(del.error !== null || (del.data ?? []).length === 0).toBe(true);
    const rpc = await a.rpc("next_invoice_number");
    expect(rpc.error).not.toBeNull();

    // And the order is untouched.
    const { data: row } = await admin.from("orders").select("price_cents").eq("id", orderA).single();
    expect(row!.price_cents).toBeGreaterThan(0);
  });
});
