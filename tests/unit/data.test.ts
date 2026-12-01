import { beforeEach, describe, expect, it } from "vitest";
import * as data from "@/lib/data";
import { quote } from "@/lib/pricing";
import { createOrderAction, approveOrderAction, requestRevisionAction, cancelOrderAction, addCommentAction } from "@/lib/actions/client";
import { deliverOrderAction, adminUpdateOrderAction, updateRatesAction } from "@/lib/actions/admin";

const order = {
  contentType: "seo_article",
  title: "Test order",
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

beforeEach(async () => {
  await data.resetDemoData();
});

describe("order lifecycle", () => {
  it("creates an order with a server-computed price", async () => {
    const res = await createOrderAction({ ...order, priceCents: 1 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const got = await data.getClientOrder(res.data.id);
    expect(got?.order.status).toBe("submitted");
    expect(got?.order.priceCents).toBe(quote(order).totalCents);
    expect(got?.events[0].message).toBe("Order placed");
  });

  it("returns field errors for invalid input", async () => {
    const res = await createOrderAction({ ...order, title: "x" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fieldErrors?.title).toBeTruthy();
  });

  it("runs submit → deliver → revision → deliver → approve", async () => {
    const created = await createOrderAction(order);
    if (!created.ok) throw new Error(created.error);
    const id = created.data.id;

    // Approve is not allowed before delivery
    expect((await approveOrderAction(id)).ok).toBe(false);

    await adminUpdateOrderAction({ orderId: id, status: "in_progress", writerId: "s_3" });
    expect((await deliverOrderAction({ orderId: id, title: "v1", body: "word ".repeat(60), note: "" })).ok).toBe(true);
    expect((await data.getClientOrder(id))?.order.status).toBe("delivered");

    expect((await requestRevisionAction({ orderId: id, notes: "short" })).ok).toBe(false);
    expect((await requestRevisionAction({ orderId: id, notes: "Please shorten the intro section." })).ok).toBe(true);
    expect((await data.getClientOrder(id))?.order.status).toBe("revision_requested");

    await deliverOrderAction({ orderId: id, title: "v2", body: "word ".repeat(80), note: "Fixed" });
    const afterV2 = await data.getClientOrder(id);
    expect(afterV2?.deliverables.map((d) => d.version)).toEqual([2, 1]);
    expect(afterV2?.revisions.every((r) => r.status === "resolved")).toBe(true);

    expect((await approveOrderAction(id)).ok).toBe(true);
    expect((await data.getClientOrder(id))?.order.status).toBe("completed");
    expect((await data.getClientOrder(id))?.order.progress).toBe(100);
  });

  it("only cancels orders that haven't started", async () => {
    const created = await createOrderAction(order);
    if (!created.ok) throw new Error(created.error);
    await adminUpdateOrderAction({ orderId: created.data.id, status: "in_progress" });
    const res = await cancelOrderAction(created.data.id);
    expect(res.ok).toBe(false);
  });
});

describe("tenant isolation (mock RLS)", () => {
  it("hides other organizations' orders from the client", async () => {
    const all = await data.listAllOrders();
    const foreign = all.find((o) => o.orgId !== "org_1")!;
    expect(await data.getClientOrder(foreign.id)).toBeNull();
    expect((await data.listOrders()).every((o) => o.orgId === "org_1")).toBe(true);
  });

  it("blocks client mutations on other organizations' orders", async () => {
    const foreign = (await data.listAllOrders()).find((o) => o.orgId !== "org_1" && o.status === "delivered");
    if (foreign) expect((await approveOrderAction(foreign.id)).ok).toBe(false);
    const any = (await data.listAllOrders()).find((o) => o.orgId !== "org_1")!;
    expect((await addCommentAction({ orderId: any.id, body: "hi" })).ok).toBe(false);
  });

  it("hides other organizations' deliverables and invoices", async () => {
    const foreign = (await data.listAllOrders()).find((o) => o.orgId !== "org_1" && ["delivered", "completed"].includes(o.status));
    if (foreign) {
      const d = (await data.getOrder(foreign.id))!.deliverables[0];
      expect(await data.getDeliverable(d.id)).toBeNull();
      expect(await data.getDeliverable(d.id, { staff: true })).not.toBeNull();
    }
  });
});

describe("pricing admin", () => {
  it("new orders use updated rates", async () => {
    await updateRatesAction({ seo_article: 30 });
    const res = await createOrderAction(order);
    if (!res.ok) throw new Error(res.error);
    const o = (await data.getClientOrder(res.data.id))!.order;
    expect(o.priceCents).toBe(quote(order, { seo_article: 30 }).totalCents);
  });
});
