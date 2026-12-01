/**
 * Data access layer — the ONLY module pages and actions use for data.
 * Phase 2: backed by the mock DB (lib/mock/db). Phase 3: same signatures, Supabase underneath.
 * Business rules (status transitions, pricing, events, notifications) live here.
 */
import "server-only";
import { connection } from "next/server";
import { getDb, persist, resetDb, uid, type MockDB } from "../mock/db";
import { STATUSES } from "../catalog";
import { estimateDueDate, quote } from "../pricing";
import type {
  BrandProfile,
  ContentTypeId,
  Invoice,
  Notification,
  Order,
  OrderStatus,
  Organization,
  Role,
  StaffMember,
} from "../types";
import type { OrderInput } from "../validation/order";

async function db() {
  await connection();
  return getDb();
}

const now = () => new Date().toISOString();
const ACTIVE: OrderStatus[] = ["submitted", "in_progress", "in_review", "delivered", "revision_requested", "on_hold"];
const byNewest = <T extends { createdAt: string }>(a: T, b: T) => +new Date(b.createdAt) - +new Date(a.createdAt);

export class DataError extends Error {
  constructor(
    message: string,
    public code: "not_found" | "forbidden" | "invalid_state" | "conflict" = "invalid_state",
  ) {
    super(message);
  }
}

/* ======================= session ======================= */

export async function getSession() {
  const d = await db();
  const user = d.team.find((m) => m.id === d.currentUserId)!;
  const org = d.organizations.find((o) => o.id === d.currentOrgId)!;
  return { user, org, isStaff: true };
}

/* ======================= reads: client ======================= */

export async function listOrders(orgId?: string): Promise<Order[]> {
  const d = await db();
  const id = orgId ?? d.currentOrgId;
  return d.orders.filter((o) => o.orgId === id).sort(byNewest);
}

function eventsOf(d: MockDB, orderId: string) {
  return d.events.filter((e) => e.orderId === orderId).sort((a, b) => +new Date(b.at) - +new Date(a.at));
}

export async function getOrder(id: string) {
  const d = await db();
  const order = d.orders.find((o) => o.id === id);
  if (!order) return null;
  return {
    order,
    org: d.organizations.find((o) => o.id === order.orgId)!,
    events: eventsOf(d, id),
    comments: d.comments.filter((c) => c.orderId === id).sort((a, b) => +new Date(a.at) - +new Date(b.at)),
    deliverables: d.deliverables.filter((x) => x.orderId === id).sort((a, b) => b.version - a.version),
    revisions: d.revisions.filter((r) => r.orderId === id).sort(byNewest),
    writer: d.staff.find((s) => s.id === order.writerId),
    editor: d.staff.find((s) => s.id === order.editorId),
    brandProfile: d.brandProfiles.find((b) => b.id === order.brandProfileId),
  };
}

/** Client-scoped order read — returns null for other orgs' orders (mirrors RLS in Phase 3). */
export async function getClientOrder(id: string) {
  const d = await db();
  const data = await getOrder(id);
  if (!data || data.order.orgId !== d.currentOrgId) return null;
  return data;
}

export async function getDashboard() {
  const d = await db();
  const orders = await listOrders();
  const active = orders.filter((o) => ACTIVE.includes(o.status));
  const needsReview = orders.filter((o) => o.status === "delivered");
  const upcoming = [...active].sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt)).slice(0, 5);
  const chart = monthlyWords(d, d.currentOrgId);
  const [prev, cur] = chart.slice(-2);
  return {
    orders,
    active,
    needsReview,
    upcoming,
    completedCount: orders.filter((o) => o.status === "completed").length,
    wordsThisMonth: cur.words,
    wordsDelta: prev.words ? (cur.words - prev.words) / prev.words : 0,
    avgTurnaroundDays: 4.6,
    onTimeRate: 0.98,
    balanceCents: d.organizations.find((o) => o.id === d.currentOrgId)!.balanceCents,
    chart,
    activity: orders
      .flatMap((o) => eventsOf(d, o.id).map((e) => ({ ...e, orderTitle: o.title })))
      .sort((a, b) => +new Date(b.at) - +new Date(a.at))
      .slice(0, 6),
  };
}

/** Words delivered per month for the last 6 months (baseline history + real deliveries). */
function monthlyWords(d: MockDB, orgId?: string) {
  const base = [18400, 22100, 19800, 26500, 31200, 34800];
  const out: { month: string; words: number }[] = [];
  const today = new Date();
  for (let i = 5; i >= 0; i--) {
    const m = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
    const key = `${m.getUTCFullYear()}-${m.getUTCMonth()}`;
    const live = d.deliverables
      .filter((x) => {
        const o = d.orders.find((y) => y.id === x.orderId);
        if (!o || (orgId && o.orgId !== orgId)) return false;
        if (!x.id.startsWith("dlv_")) return false; // only count deliveries made in-app on top of the baseline
        const t = new Date(x.deliveredAt);
        return `${t.getUTCFullYear()}-${t.getUTCMonth()}` === key;
      })
      .reduce((s, x) => s + x.wordCount, 0);
    out.push({ month: m.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), words: base[5 - i] + live });
  }
  return out;
}

export async function listDeliveredContent() {
  const d = await db();
  const orders = await listOrders();
  return orders.flatMap((o) =>
    d.deliverables
      .filter((x) => x.orderId === o.id)
      .sort((a, b) => b.version - a.version)
      .slice(0, 1)
      .map((x) => ({ ...x, order: o })),
  );
}

export async function getDeliverable(id: string, opts: { staff?: boolean } = {}) {
  const d = await db();
  const dlv = d.deliverables.find((x) => x.id === id);
  if (!dlv) return null;
  const order = d.orders.find((o) => o.id === dlv.orderId)!;
  if (!opts.staff && order.orgId !== d.currentOrgId) return null;
  return { ...dlv, order };
}

export const listBrandProfiles = async () => (await db()).brandProfiles;
export async function listInvoices() {
  const d = await db();
  return d.invoices.filter((i) => i.orgId === d.currentOrgId).sort((a, b) => +new Date(b.issuedAt) - +new Date(a.issuedAt));
}
export async function getInvoice(id: string, opts: { staff?: boolean } = {}) {
  const d = await db();
  const inv = d.invoices.find((i) => i.id === id);
  if (!inv || (!opts.staff && inv.orgId !== d.currentOrgId)) return null;
  return { invoice: inv, org: d.organizations.find((o) => o.id === inv.orgId)! };
}
export const listTeam = async () => (await db()).team;
export async function listNotifications(audience: "client" | "staff" = "client") {
  const d = await db();
  return d.notifications.filter((n) => (n.audience ?? "client") === audience).sort((a, b) => +new Date(b.at) - +new Date(a.at));
}
export async function getSettings() {
  const d = await db();
  return { profile: d.profile, workspace: d.workspace, notificationPrefs: d.notificationPrefs, billing: d.billing, admin: d.admin };
}
export async function getRates() {
  return (await db()).rates;
}
export async function getBillingSummary() {
  const d = await db();
  const month = new Date().getUTCMonth();
  const spentCents = d.orders
    .filter((o) => o.orgId === d.currentOrgId && o.status !== "cancelled" && o.status !== "draft" && new Date(o.createdAt).getUTCMonth() === month)
    .reduce((s, o) => s + o.priceCents, 0);
  return { spentCents, budgetCents: d.billing.monthlyBudgetCents };
}

/* ======================= reads: admin ======================= */

export async function adminOverview() {
  const d = await db();
  const all = d.orders;
  const t = Date.now();
  const active = all.filter((o) => ACTIVE.includes(o.status));
  const unassigned = all.filter((o) => o.status === "submitted" && !o.writerId);
  const overdue = active.filter((o) => +new Date(o.dueAt) < t && o.status !== "delivered");
  const revenueCents = all.filter((o) => o.status === "completed").reduce((s, o) => s + o.priceCents, 0);
  const pipelineCents = active.reduce((s, o) => s + o.priceCents, 0);
  return {
    all,
    active,
    unassigned,
    overdue,
    revenueCents,
    pipelineCents,
    staff: d.staff.map((s) => ({ ...s, activeOrders: activeCount(d, s.id) })),
    orgs: d.organizations,
    chart: monthlyWords(d),
  };
}

const activeCount = (d: MockDB, staffId: string) =>
  d.orders.filter((o) => (o.writerId === staffId || o.editorId === staffId) && ACTIVE.includes(o.status)).length;

export const listAllOrders = async () => [...(await db()).orders].sort(byNewest);
export const listOrganizations = async () => (await db()).organizations;
export const getOrganization = async (id: string) => (await db()).organizations.find((o) => o.id === id) ?? null;
export async function listStaff(): Promise<StaffMember[]> {
  const d = await db();
  return d.staff.map((s) => ({ ...s, activeOrders: activeCount(d, s.id) }));
}
export const listAllInvoices = async () => [...(await db()).invoices].sort((a, b) => +new Date(b.issuedAt) - +new Date(a.issuedAt));

/* ======================= helpers ======================= */

/** Plain-text preview of Markdown: drops line-start markers, emphasis and tags; keeps hyphens in words. */
export function toExcerpt(md: string, max = 260) {
  const text = md
    .replace(/<[^>]*>/g, "")
    .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/gm, "")
    .replace(/(\*\*|__|\*|_|`)(.+?)\1/g, "$2")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

function requireOrder(d: MockDB, id: string, scope: "client" | "staff") {
  const o = d.orders.find((x) => x.id === id);
  if (!o || (scope === "client" && o.orgId !== d.currentOrgId)) throw new DataError("Order not found", "not_found");
  return o;
}

function logEvent(d: MockDB, orderId: string, type: Parameters<typeof eventOf>[0], actor: string, message: string) {
  d.events.push(eventOf(type, orderId, actor, message));
}
function eventOf(type: "created" | "status" | "comment" | "delivery" | "revision" | "assigned", orderId: string, actor: string, message: string) {
  return { id: uid("ev"), orderId, type, actor, message, at: now() };
}

function notify(d: MockDB, n: Omit<Notification, "id" | "at" | "read">) {
  d.notifications.unshift({ ...n, id: uid("n"), at: now(), read: false });
}

function setStatus(o: Order, status: OrderStatus) {
  o.status = status;
  o.progress = STATUSES[status].progress;
}

const me = (d: MockDB) => d.team.find((m) => m.id === d.currentUserId)!;

/* ======================= mutations: client ======================= */

export async function createOrder(input: OrderInput) {
  const d = await db();
  const priceCents = quote(input, d.rates).totalCents;
  const org = d.organizations.find((o) => o.id === d.currentOrgId)!;
  const number = d.nextOrderNumber++;
  const order: Order = {
    id: `ord_${number}`,
    number,
    orgId: org.id,
    title: input.title,
    contentType: input.contentType,
    status: "submitted",
    wordCount: input.wordCount,
    quantity: input.quantity,
    turnaround: input.turnaround,
    tier: input.tier,
    addOns: input.addOns,
    priority: input.priority,
    keywords: input.keywords,
    tone: input.tone,
    audience: input.audience ?? "",
    brief: input.brief + (input.references ? `\n\nReferences:\n${input.references}` : ""),
    brandProfileId: input.brandProfileId,
    priceCents,
    createdAt: now(),
    dueAt: estimateDueDate(input.turnaround).toISOString(),
    progress: STATUSES.submitted.progress,
  };
  d.orders.push(order);
  logEvent(d, order.id, "created", me(d).name, "Order placed");
  notify(d, { audience: "staff", kind: "status", title: `New order from ${org.name}`, body: `“${order.title}” needs a writer.`, href: `/admin/orders/${order.id}` });
  persist();
  return order;
}

export async function duplicateOrder(id: string) {
  const d = await db();
  const src = requireOrder(d, id, "client");
  const number = d.nextOrderNumber++;
  const copy: Order = {
    ...structuredClone(src),
    id: `ord_${number}`,
    number,
    title: `${src.title} (copy)`,
    status: "draft",
    progress: 0,
    writerId: undefined,
    editorId: undefined,
    deliveredAt: undefined,
    createdAt: now(),
    dueAt: estimateDueDate(src.turnaround).toISOString(),
    priceCents: quote(src, d.rates).totalCents,
  };
  d.orders.push(copy);
  logEvent(d, copy.id, "created", me(d).name, `Duplicated from #${src.number}`);
  persist();
  return copy;
}

export async function submitDraft(id: string) {
  const d = await db();
  const o = requireOrder(d, id, "client");
  if (o.status !== "draft") throw new DataError("Only drafts can be submitted");
  setStatus(o, "submitted");
  o.createdAt = now();
  logEvent(d, o.id, "status", me(d).name, "Order submitted");
  persist();
}

export async function cancelOrder(id: string) {
  const d = await db();
  const o = requireOrder(d, id, "client");
  if (!["draft", "submitted", "on_hold"].includes(o.status)) throw new DataError("This order is already in production — contact support to cancel.");
  setStatus(o, "cancelled");
  logEvent(d, o.id, "status", me(d).name, "Order cancelled");
  notify(d, { audience: "staff", kind: "status", title: "Order cancelled", body: `#${o.number} “${o.title}”`, href: `/admin/orders/${o.id}` });
  persist();
}

export async function approveOrder(id: string) {
  const d = await db();
  const o = requireOrder(d, id, "client");
  if (o.status !== "delivered") throw new DataError("Only delivered orders can be approved");
  setStatus(o, "completed");
  d.revisions.filter((r) => r.orderId === id).forEach((r) => (r.status = "resolved"));
  logEvent(d, o.id, "status", me(d).name, "Approved & completed");
  notify(d, { audience: "staff", kind: "status", title: "Order approved", body: `#${o.number} “${o.title}” was approved.`, href: `/admin/orders/${o.id}` });
  persist();
}

export async function requestRevision(id: string, notes: string) {
  const d = await db();
  const o = requireOrder(d, id, "client");
  if (o.status !== "delivered") throw new DataError("Revisions can only be requested on delivered work");
  setStatus(o, "revision_requested");
  const latest = d.deliverables.filter((x) => x.orderId === id).sort((a, b) => b.version - a.version)[0];
  d.revisions.push({ id: uid("rev"), orderId: id, deliverableId: latest?.id, notes, status: "open", createdAt: now() });
  logEvent(d, o.id, "revision", me(d).name, "Requested a revision");
  notify(d, { audience: "staff", kind: "status", title: "Revision requested", body: notes.slice(0, 120), href: `/admin/orders/${o.id}` });
  persist();
}

export async function addComment(orderId: string, body: string, as: "client" | "staff") {
  const d = await db();
  const o = requireOrder(d, orderId, as);
  const author = as === "client" ? me(d) : d.staff[0];
  d.comments.push({ id: uid("c"), orderId, author: { id: author.id, name: author.name, email: author.email, avatarColor: author.avatarColor }, isStaff: as === "staff", body, at: now() });
  if (as === "staff") notify(d, { kind: "comment", title: `New message from ${author.name}`, body: `“${body.slice(0, 80)}”`, href: `/orders/${o.id}` });
  else notify(d, { audience: "staff", kind: "comment", title: `Client message on #${o.number}`, body: `“${body.slice(0, 80)}”`, href: `/admin/orders/${o.id}` });
  persist();
}

export async function markNotificationsRead(ids: string[] | "all", audience: "client" | "staff" = "client") {
  const d = await db();
  for (const n of d.notifications) if ((n.audience ?? "client") === audience && (ids === "all" || ids.includes(n.id))) n.read = true;
  persist();
}

export async function updateProfile(input: { firstName: string; lastName: string; email: string; phone: string; timezone: string }) {
  const d = await db();
  const u = me(d);
  u.name = `${input.firstName} ${input.lastName}`.trim();
  u.email = input.email;
  d.profile = { phone: input.phone, timezone: input.timezone };
  persist();
}

export async function updateWorkspace(input: { name: string; website: string; industry: string; address: string; instructions: string }) {
  const d = await db();
  const org = d.organizations.find((o) => o.id === d.currentOrgId)!;
  org.name = input.name;
  d.workspace = { website: input.website, industry: input.industry, address: input.address, instructions: input.instructions };
  persist();
}

export async function updateNotificationPrefs(prefs: MockDB["notificationPrefs"]) {
  const d = await db();
  d.notificationPrefs = { ...d.notificationPrefs, ...prefs };
  persist();
}

export async function updateBillingSettings(patch: Partial<MockDB["billing"]>) {
  const d = await db();
  d.billing = { ...d.billing, ...patch };
  persist();
}

export async function addFunds(amountCents: number) {
  const d = await db();
  const org = d.organizations.find((o) => o.id === d.currentOrgId)!;
  org.balanceCents += amountCents;
  const inv: Invoice = {
    id: uid("inv"),
    number: `INV-2026-${String(d.nextInvoiceNumber++).padStart(4, "0")}`,
    orgId: org.id,
    amountCents,
    status: "paid",
    issuedAt: now(),
    dueAt: now(),
    orderIds: [],
  };
  d.invoices.push(inv);
  notify(d, { kind: "billing", title: "Funds added", body: `${(amountCents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })} added to your balance.`, href: "/billing" });
  persist();
  return org.balanceCents;
}

/* ----- team ----- */

export async function inviteMember(email: string, role: Exclude<Role, "owner">) {
  const d = await db();
  if (d.team.some((m) => m.email.toLowerCase() === email)) throw new DataError("That person is already on your team", "conflict");
  d.team.push({ id: uid("u"), name: email, email, role, status: "invited", avatarColor: "#71717a" });
  persist();
}

export async function changeMemberRole(memberId: string, role: Exclude<Role, "owner">) {
  const d = await db();
  const m = d.team.find((x) => x.id === memberId);
  if (!m) throw new DataError("Member not found", "not_found");
  if (m.role === "owner") throw new DataError("The owner's role can't be changed", "forbidden");
  m.role = role;
  persist();
}

export async function removeMember(memberId: string) {
  const d = await db();
  const m = d.team.find((x) => x.id === memberId);
  if (!m) throw new DataError("Member not found", "not_found");
  if (m.role === "owner") throw new DataError("The owner can't be removed", "forbidden");
  d.team = d.team.filter((x) => x.id !== memberId);
  persist();
}

/* ----- brand profiles ----- */

export async function saveBrandProfile(input: Omit<BrandProfile, "id" | "isDefault" | "updatedAt"> & { id?: string }) {
  const d = await db();
  if (input.id) {
    const bp = d.brandProfiles.find((b) => b.id === input.id);
    if (!bp) throw new DataError("Profile not found", "not_found");
    Object.assign(bp, { ...input, updatedAt: now() });
    persist();
    return bp;
  }
  const bp: BrandProfile = { ...input, id: uid("bp"), isDefault: d.brandProfiles.length === 0, updatedAt: now() };
  d.brandProfiles.push(bp);
  persist();
  return bp;
}

export async function setDefaultBrandProfile(id: string) {
  const d = await db();
  if (!d.brandProfiles.some((b) => b.id === id)) throw new DataError("Profile not found", "not_found");
  d.brandProfiles.forEach((b) => (b.isDefault = b.id === id));
  persist();
}

export async function deleteBrandProfile(id: string) {
  const d = await db();
  const bp = d.brandProfiles.find((b) => b.id === id);
  if (!bp) throw new DataError("Profile not found", "not_found");
  d.brandProfiles = d.brandProfiles.filter((b) => b.id !== id);
  if (bp.isDefault && d.brandProfiles[0]) d.brandProfiles[0].isDefault = true;
  d.orders.forEach((o) => o.brandProfileId === id && (o.brandProfileId = undefined));
  persist();
}

export async function createSupportMessage(subject: string, body: string) {
  const d = await db();
  d.support.push({ id: uid("sup"), subject, body, at: now() });
  notify(d, { audience: "staff", kind: "comment", title: `Support: ${subject}`, body: body.slice(0, 100), href: "/admin" });
  persist();
}

/* ======================= mutations: admin ======================= */

export async function adminUpdateOrder(input: { orderId: string; status: OrderStatus; writerId?: string; editorId?: string }) {
  const d = await db();
  const o = requireOrder(d, input.orderId, "staff");
  const actor = d.staff[0].name;
  for (const key of ["writerId", "editorId"] as const) {
    const next = input[key] || undefined;
    if (next !== o[key]) {
      if (next && !d.staff.some((s) => s.id === next)) throw new DataError("Unknown staff member", "not_found");
      o[key] = next;
      const who = d.staff.find((s) => s.id === next);
      logEvent(d, o.id, "assigned", actor, who ? `${key === "writerId" ? "Writer" : "Editor"}: ${who.name}` : `${key === "writerId" ? "Writer" : "Editor"} unassigned`);
    }
  }
  if (input.status !== o.status) {
    setStatus(o, input.status);
    logEvent(d, o.id, "status", actor, `Status → ${STATUSES[input.status].label}`);
    notify(d, { kind: "status", title: STATUSES[input.status].label, body: `“${o.title}” is now ${STATUSES[input.status].label.toLowerCase()}.`, href: `/orders/${o.id}` });
  }
  persist();
}

export async function adminSetStatus(orderId: string, status: OrderStatus) {
  const d = await db();
  const o = requireOrder(d, orderId, "staff");
  return adminUpdateOrder({ orderId, status, writerId: o.writerId, editorId: o.editorId });
}

export async function deliverOrder(input: { orderId: string; title: string; body: string; note: string }) {
  const d = await db();
  const o = requireOrder(d, input.orderId, "staff");
  if (["cancelled", "draft", "completed"].includes(o.status)) throw new DataError(`Can't deliver a ${STATUSES[o.status].label.toLowerCase()} order`);
  const version = d.deliverables.filter((x) => x.orderId === o.id).length + 1;
  const words = input.body.split(/\s+/).filter(Boolean).length;
  d.deliverables.push({
    id: uid("dlv"),
    orderId: o.id,
    version,
    title: input.title,
    wordCount: words,
    excerpt: toExcerpt(input.body),
    deliveredAt: now(),
    format: "md",
    body: input.body,
    note: input.note || undefined,
  });
  setStatus(o, "delivered");
  o.deliveredAt = now();
  d.revisions.filter((r) => r.orderId === o.id && r.status === "open").forEach((r) => (r.status = "resolved"));
  logEvent(d, o.id, "delivery", d.staff[0].name, `Delivered version ${version}`);
  notify(d, { kind: "delivery", title: "Ready for review", body: `“${o.title}” has been delivered.`, href: `/orders/${o.id}` });
  persist();
}

export async function createClient(input: {
  firstName: string;
  lastName: string;
  companyId: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  country: string;
  settings: Record<string, boolean>;
}) {
  const d = await db();
  const contactName = `${input.firstName} ${input.lastName}`.trim();
  if (input.companyId) {
    const org = d.organizations.find((o) => o.id === input.companyId);
    if (!org) throw new DataError("Company not found", "not_found");
    if (contactName) org.contact = { ...org.contact, name: contactName, email: input.email || org.contact.email };
    org.settings = { ...org.settings, ...input.settings };
    persist();
    return org;
  }
  const name = input.companyName || contactName;
  if (d.organizations.some((o) => o.name.toLowerCase() === name.toLowerCase())) throw new DataError("A client with that name already exists", "conflict");
  const colors = ["#2563eb", "#7c3aed", "#16a34a", "#d97706", "#0891b2", "#db2777"];
  const org: Organization = {
    id: uid("org"),
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    plan: "starter",
    balanceCents: 0,
    logoColor: colors[d.organizations.length % colors.length],
    industry: "Other",
    createdAt: now(),
    contact: { id: uid("c"), name: contactName || name, email: input.email, avatarColor: "#71717a" },
    status: "active",
    phone: input.phone,
    address: input.address,
    country: input.country,
    settings: input.settings,
  };
  d.organizations.push(org);
  persist();
  return org;
}

export async function updateClientSetting(orgId: string, key: string, value: boolean) {
  const d = await db();
  const org = d.organizations.find((o) => o.id === orgId);
  if (!org) throw new DataError("Client not found", "not_found");
  org.settings = { ...org.settings, [key]: value };
  persist();
}

export async function addStaff(input: { name: string; email: string; role: StaffMember["role"]; specialties: ContentTypeId[]; capacityWords: number }) {
  const d = await db();
  if (d.staff.some((s) => s.email.toLowerCase() === input.email)) throw new DataError("A staff member with that email exists", "conflict");
  const colors = ["#0891b2", "#db2777", "#4f46e5", "#16a34a"];
  d.staff.push({ ...input, id: uid("s"), avatarColor: colors[d.staff.length % colors.length], activeOrders: 0, rating: 5 });
  persist();
}

export async function createInvoice(input: { orgId: string; amountCents: number; dueInDays: number }) {
  const d = await db();
  if (!d.organizations.some((o) => o.id === input.orgId)) throw new DataError("Client not found", "not_found");
  const due = new Date();
  due.setDate(due.getDate() + input.dueInDays);
  const inv: Invoice = {
    id: uid("inv"),
    number: `INV-2026-${String(d.nextInvoiceNumber++).padStart(4, "0")}`,
    orgId: input.orgId,
    amountCents: input.amountCents,
    status: "open",
    issuedAt: now(),
    dueAt: due.toISOString(),
    orderIds: [],
  };
  d.invoices.push(inv);
  if (input.orgId === d.currentOrgId) notify(d, { kind: "billing", title: `Invoice ${inv.number} issued`, body: `${(inv.amountCents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })} due in ${input.dueInDays} days.`, href: "/billing" });
  persist();
  return inv;
}

export async function setInvoiceStatus(id: string, status: Invoice["status"]) {
  const d = await db();
  const inv = d.invoices.find((i) => i.id === id);
  if (!inv) throw new DataError("Invoice not found", "not_found");
  inv.status = status;
  persist();
}

export async function updateRates(rates: Partial<Record<ContentTypeId, number>>) {
  const d = await db();
  d.rates = { ...d.rates, ...rates };
  persist();
}

export async function updateAdminSettings(patch: Partial<MockDB["admin"]>) {
  const d = await db();
  d.admin = { ...d.admin, ...patch };
  persist();
}

export async function resetDemoData() {
  await connection();
  await resetDb();
}
