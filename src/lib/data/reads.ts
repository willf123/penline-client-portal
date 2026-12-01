import "server-only";
import type { Invoice, Notification, Order, OrderStatus, StaffMember, TeamMember } from "../types";
import {
  getAuth,
  getSession,
  isUuid,
  must,
  toBrand,
  toComment,
  toDeliverable,
  toEvent,
  toInvoice,
  toNotification,
  toOrder,
  toOrg,
  toRevision,
  toStaff,
  userDb,
} from "./core";

/**
 * Reads. Every query runs through the user's RLS-scoped client, so the database
 * decides what's visible. Client-portal reads also filter to the current org
 * explicitly, because staff can see every org through RLS.
 */

export const ACTIVE: OrderStatus[] = ["submitted", "in_progress", "in_review", "delivered", "revision_requested", "on_hold"];

/* ======================= client ======================= */

export async function listOrders(orgId?: string): Promise<Order[]> {
  const id = orgId ?? (await getSession()).org.id;
  if (!isUuid(id)) return [];
  const sb = await userDb();
  const rows = must(await sb.from("orders").select("*").eq("org_id", id).order("created_at", { ascending: false }), "orders read");
  return rows.map(toOrder);
}

export async function getOrder(id: string) {
  if (!isUuid(id)) return null;
  const sb = await userDb();
  const row = must(await sb.from("orders").select("*, organizations(*)").eq("id", id).maybeSingle(), "order read");
  if (!row?.organizations) return null;
  const order = toOrder(row);
  const staffIds = [order.writerId, order.editorId].filter(Boolean) as string[];
  const [events, comments, deliverables, revisions, staff, brand] = await Promise.all([
    sb.from("order_events").select("*").eq("order_id", id).order("created_at", { ascending: false }),
    sb.from("comments").select("*").eq("order_id", id).order("created_at"),
    sb.from("deliverables").select("*").eq("order_id", id).order("version", { ascending: false }),
    sb.from("revision_requests").select("*").eq("order_id", id).order("created_at", { ascending: false }),
    staffIds.length ? sb.from("staff_members").select("*").in("id", staffIds) : Promise.resolve({ data: [], error: null }),
    order.brandProfileId ? sb.from("brand_profiles").select("*").eq("id", order.brandProfileId).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  const staffRows = must(staff, "staff read");
  const brandRow = must(brand, "brand read");
  const findStaff = (sid?: string) => {
    const s = staffRows.find((x) => x.id === sid);
    return s ? toStaff(s) : undefined;
  };
  return {
    order,
    org: toOrg(row.organizations),
    events: must(events, "events read").map(toEvent),
    comments: must(comments, "comments read").map(toComment),
    deliverables: must(deliverables, "deliverables read").map(toDeliverable),
    revisions: must(revisions, "revisions read").map(toRevision),
    writer: findStaff(order.writerId),
    editor: findStaff(order.editorId),
    brandProfile: brandRow ? toBrand(brandRow) : undefined,
  };
}

/** Client-portal order read: null unless the order belongs to the current workspace. */
export async function getClientOrder(id: string) {
  const [s, data] = await Promise.all([getSession(), getOrder(id)]);
  if (!data || data.order.orgId !== s.org.id) return null;
  return data;
}

/** Words delivered per month for the last 6 months, from real deliveries. */
async function monthlyWords(orgId?: string) {
  const sb = await userDb();
  const today = new Date();
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1));
  let q = sb.from("deliverables").select("word_count, delivered_at, orders!inner(org_id)").gte("delivered_at", start.toISOString());
  if (orgId) q = q.eq("orders.org_id", orgId);
  const rows = must(await q, "deliveries read");
  const out: { month: string; words: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const m = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
    const words = rows
      .filter((r) => {
        const t = new Date(r.delivered_at);
        return t.getUTCFullYear() === m.getUTCFullYear() && t.getUTCMonth() === m.getUTCMonth();
      })
      .reduce((sum, r) => sum + r.word_count, 0);
    out.push({ month: m.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), words });
  }
  return out;
}

const DAY = 86_400_000;

export async function getDashboard() {
  const s = await getSession();
  const sb = await userDb();
  const [orders, chart, activityRes] = await Promise.all([
    listOrders(),
    monthlyWords(s.org.id),
    sb
      .from("order_events")
      .select("*, orders!inner(title, org_id)")
      .eq("orders.org_id", s.org.id)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);
  const active = orders.filter((o) => ACTIVE.includes(o.status));
  const delivered = orders.filter((o) => o.deliveredAt);
  const [prev, cur] = chart.slice(-2);
  return {
    orders,
    active,
    needsReview: orders.filter((o) => o.status === "delivered"),
    upcoming: [...active].sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt)).slice(0, 5),
    completedCount: orders.filter((o) => o.status === "completed").length,
    wordsThisMonth: cur.words,
    wordsDelta: prev.words ? (cur.words - prev.words) / prev.words : 0,
    avgTurnaroundDays: delivered.length
      ? delivered.reduce((sum, o) => sum + (+new Date(o.deliveredAt!) - +new Date(o.createdAt)) / DAY, 0) / delivered.length
      : 0,
    onTimeRate: delivered.length ? delivered.filter((o) => +new Date(o.deliveredAt!) <= +new Date(o.dueAt)).length / delivered.length : 1,
    balanceCents: s.org.balanceCents,
    chart,
    activity: must(activityRes, "activity read").map((e) => ({ ...toEvent(e), orderTitle: e.orders.title })),
  };
}

export async function listDeliveredContent() {
  const s = await getSession();
  const sb = await userDb();
  const rows = must(
    await sb.from("deliverables").select("*, orders!inner(*)").eq("orders.org_id", s.org.id).order("version", { ascending: false }),
    "content read",
  );
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!latest.has(r.order_id)) latest.set(r.order_id, r);
  return [...latest.values()]
    .sort((a, b) => +new Date(b.delivered_at) - +new Date(a.delivered_at))
    .map((r) => ({ ...toDeliverable(r), order: toOrder(r.orders) }));
}

export async function getDeliverable(id: string, opts: { staff?: boolean } = {}) {
  if (!isUuid(id)) return null;
  const a = await getAuth();
  if (!a) return null;
  const sb = await userDb();
  const row = must(await sb.from("deliverables").select("*, orders(*)").eq("id", id).maybeSingle(), "deliverable read");
  if (!row?.orders) return null;
  if (!(opts.staff && a.isStaff) && row.orders.org_id !== a.org?.id) return null;
  return { ...toDeliverable(row), order: toOrder(row.orders) };
}

export async function listBrandProfiles() {
  const s = await getSession();
  const sb = await userDb();
  return must(await sb.from("brand_profiles").select("*").eq("org_id", s.org.id).order("created_at"), "brand read").map(toBrand);
}

export async function listInvoices(): Promise<Invoice[]> {
  const s = await getSession();
  const sb = await userDb();
  return must(await sb.from("invoices").select("*").eq("org_id", s.org.id).order("issued_at", { ascending: false }), "invoices read").map(toInvoice);
}

export async function getInvoice(id: string, opts: { staff?: boolean } = {}) {
  if (!isUuid(id)) return null;
  const a = await getAuth();
  if (!a) return null;
  const sb = await userDb();
  const row = must(await sb.from("invoices").select("*, organizations(*)").eq("id", id).maybeSingle(), "invoice read");
  if (!row?.organizations) return null;
  if (!(opts.staff && a.isStaff) && row.org_id !== a.org?.id) return null;
  return { invoice: toInvoice(row), org: toOrg(row.organizations) };
}

export async function listTeam(): Promise<TeamMember[]> {
  const s = await getSession();
  const sb = await userDb();
  const [members, invites] = await Promise.all([
    sb.from("memberships").select("role, created_at, profiles(*)").eq("org_id", s.org.id).order("created_at"),
    sb.from("invitations").select("*").eq("org_id", s.org.id).order("created_at"),
  ]);
  const active: TeamMember[] = must(members, "team read")
    .filter((m) => m.profiles)
    .map((m) => ({
      id: m.profiles!.id,
      name: m.profiles!.full_name || m.profiles!.email,
      email: m.profiles!.email,
      avatarColor: m.profiles!.avatar_color,
      role: m.role,
      status: "active",
      lastActive: m.profiles!.last_active_at ?? undefined,
    }));
  const pending: TeamMember[] = must(invites, "invites read").map((i) => ({
    id: `invite:${i.id}`,
    name: i.email,
    email: i.email,
    avatarColor: "#71717a",
    role: i.role,
    status: "invited",
  }));
  return [...active, ...pending];
}

export async function listNotifications(audience: "client" | "staff" = "client"): Promise<Notification[]> {
  const a = await getAuth();
  if (!a) return [];
  const sb = await userDb();
  const rows = must(
    await sb.from("notifications").select("*").eq("user_id", a.userId).eq("audience", audience).order("created_at", { ascending: false }).limit(50),
    "notifications read",
  );
  return rows.map(toNotification);
}

export async function getSettings() {
  const a = await getAuth();
  const sb = await userDb();
  const orgRow = a?.org ? must(await sb.from("organizations").select("*").eq("id", a.org.id).maybeSingle(), "org read") : null;
  const app = must(await sb.from("app_settings").select("*").eq("id", 1).maybeSingle(), "settings read");
  const billing = (orgRow?.billing ?? {}) as Record<string, unknown>;
  return {
    profile: { phone: a?.profile?.phone ?? "", timezone: a?.profile?.timezone ?? "America/New_York" },
    workspace: {
      website: orgRow?.website ?? "",
      industry: orgRow?.industry ?? "",
      address: orgRow?.address ?? "",
      instructions: orgRow?.instructions ?? "",
    },
    notificationPrefs: (a?.profile?.notification_prefs ?? {}) as Record<string, { email: boolean; inApp: boolean }>,
    billing: {
      lowBalanceAlerts: billing.lowBalanceAlerts !== false,
      autoTopUp: billing.autoTopUp === true,
      invoiceAttachments: billing.invoiceAttachments === true,
      monthlyBudgetCents: typeof billing.monthlyBudgetCents === "number" ? billing.monthlyBudgetCents : 400_000,
    },
    admin: { autoAssign: app?.auto_assign ?? false, overdueAlerts: app?.overdue_alerts ?? true, staff2fa: app?.staff_2fa ?? true },
  };
}

export async function getBillingSummary() {
  const [orders, settings] = await Promise.all([listOrders(), getSettings()]);
  const t = new Date();
  const spentCents = orders
    .filter((o) => {
      const c = new Date(o.createdAt);
      return o.status !== "cancelled" && o.status !== "draft" && c.getUTCMonth() === t.getUTCMonth() && c.getUTCFullYear() === t.getUTCFullYear();
    })
    .reduce((sum, o) => sum + o.priceCents, 0);
  return { spentCents, budgetCents: settings.billing.monthlyBudgetCents };
}

/* ======================= admin (staff see everything via RLS) ======================= */

async function activeCounts() {
  const sb = await userDb();
  const rows = must(await sb.from("orders").select("writer_id, editor_id").in("status", ACTIVE), "workload read");
  const counts = new Map<string, number>();
  for (const r of rows) for (const sid of [r.writer_id, r.editor_id]) if (sid) counts.set(sid, (counts.get(sid) ?? 0) + 1);
  return counts;
}

export async function listStaff(): Promise<StaffMember[]> {
  const sb = await userDb();
  const [rows, counts] = await Promise.all([sb.from("staff_members").select("*").order("created_at"), activeCounts()]);
  return must(rows, "staff read").map((r) => toStaff(r, counts.get(r.id) ?? 0));
}

export async function listAllOrders(): Promise<Order[]> {
  const sb = await userDb();
  return must(await sb.from("orders").select("*").order("created_at", { ascending: false }), "orders read").map(toOrder);
}

export async function listOrganizations() {
  const sb = await userDb();
  return must(await sb.from("organizations").select("*").order("created_at"), "orgs read").map(toOrg);
}

export async function getOrganization(id: string) {
  if (!isUuid(id)) return null;
  const sb = await userDb();
  const row = must(await sb.from("organizations").select("*").eq("id", id).maybeSingle(), "org read");
  return row ? toOrg(row) : null;
}

export async function listAllInvoices(): Promise<Invoice[]> {
  const sb = await userDb();
  return must(await sb.from("invoices").select("*").order("issued_at", { ascending: false }), "invoices read").map(toInvoice);
}

export async function adminOverview() {
  const [all, staff, orgs, chart] = await Promise.all([listAllOrders(), listStaff(), listOrganizations(), monthlyWords()]);
  const t = Date.now();
  const active = all.filter((o) => ACTIVE.includes(o.status));
  return {
    all,
    active,
    unassigned: all.filter((o) => o.status === "submitted" && !o.writerId),
    overdue: active.filter((o) => +new Date(o.dueAt) < t && o.status !== "delivered"),
    revenueCents: all.filter((o) => o.status === "completed").reduce((sum, o) => sum + o.priceCents, 0),
    pipelineCents: active.reduce((sum, o) => sum + o.priceCents, 0),
    staff,
    orgs,
    chart,
  };
}
