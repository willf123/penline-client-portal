import "server-only";
import { STATUSES } from "../catalog";
import { formatCurrency } from "../utils";
import type { ContentTypeId, Invoice, OrderStatus, StaffMember } from "../types";
import { DataError, adminDb, isUuid, logEvent, must, notifyOrg, now, requireStaffAuth, toOrder, toOrg, userDb } from "./core";
import { nextInvoiceNumber } from "./mutations";
import { toExcerpt } from "./text";
import { isDemoEmail } from "./demo-constants";

/** Staff mutations. requireStaffAuth() is checked here too, not only in the action guard. */

async function requireAnyOrder(id: string) {
  const a = await requireStaffAuth();
  if (!isUuid(id)) throw new DataError("Order not found", "not_found");
  const sb = await userDb();
  const row = must(await sb.from("orders").select("*").eq("id", id).maybeSingle(), "order read");
  if (!row) throw new DataError("Order not found", "not_found");
  return { a, order: toOrder(row) };
}

export async function adminUpdateOrder(input: { orderId: string; status: OrderStatus; writerId?: string; editorId?: string }) {
  const { a, order } = await requireAnyOrder(input.orderId);
  const actor = a.staff.name;
  const patch: { writer_id?: string | null; editor_id?: string | null; status?: OrderStatus; progress?: number } = {};
  const events: Array<Parameters<typeof logEvent>> = [];

  const wanted = [input.writerId, input.editorId].filter(Boolean) as string[];
  const sb = await userDb();
  const known = wanted.length ? must(await sb.from("staff_members").select("id, name").in("id", wanted.filter(isUuid)), "staff read") : [];
  for (const [key, col, label] of [["writerId", "writer_id", "Writer"], ["editorId", "editor_id", "Editor"]] as const) {
    const next = input[key] || undefined;
    if (next === order[key]) continue;
    const who = known.find((s) => s.id === next);
    if (next && !who) throw new DataError("Unknown staff member", "not_found");
    patch[col] = next ?? null;
    events.push([order.id, "assigned", actor, who ? `${label}: ${who.name}` : `${label} unassigned`]);
  }
  const statusChanged = input.status !== order.status;
  if (statusChanged) {
    patch.status = input.status;
    patch.progress = STATUSES[input.status].progress;
    events.push([order.id, "status", actor, `Status → ${STATUSES[input.status].label}`]);
  }
  if (!events.length) return;

  // Conditional on the status we read, so two staff editing at once can't clobber each other.
  const rows = must(await adminDb().from("orders").update(patch).eq("id", order.id).eq("status", order.status).select("id"), "order update");
  if (!rows.length) throw new DataError("This order changed in the meantime. Refresh and try again.", "conflict");
  await Promise.all(events.map((e) => logEvent(...e)));
  if (statusChanged) {
    const label = STATUSES[input.status].label;
    await notifyOrg(order.orgId, { kind: "status", title: label, body: `“${order.title}” is now ${label.toLowerCase()}.`, href: `/orders/${order.id}` });
  }
}

export async function adminSetStatus(orderId: string, status: OrderStatus) {
  const { order } = await requireAnyOrder(orderId);
  return adminUpdateOrder({ orderId, status, writerId: order.writerId, editorId: order.editorId });
}

export async function deliverOrder(input: { orderId: string; title: string; body: string; note: string }) {
  const { a, order } = await requireAnyOrder(input.orderId);
  if (["cancelled", "draft", "completed"].includes(order.status)) throw new DataError(`Can't deliver a ${STATUSES[order.status].label.toLowerCase()} order`);
  const last = must(
    await adminDb().from("deliverables").select("version").eq("order_id", order.id).order("version", { ascending: false }).limit(1).maybeSingle(),
    "deliverable read",
  );
  const version = (last?.version ?? 0) + 1;
  must(
    await adminDb().from("deliverables").insert({
      order_id: order.id,
      version,
      title: input.title,
      word_count: input.body.split(/\s+/).filter(Boolean).length,
      excerpt: toExcerpt(input.body),
      body: input.body,
      format: "md",
      note: input.note || null,
    }),
    "deliverable insert",
  );
  const rows = must(
    await adminDb()
      .from("orders")
      .update({ status: "delivered", progress: STATUSES.delivered.progress, delivered_at: now() })
      .eq("id", order.id)
      .eq("status", order.status)
      .select("id"),
    "order update",
  );
  if (!rows.length) throw new DataError("This order changed in the meantime. Refresh and try again.", "conflict");
  await Promise.all([
    adminDb().from("revision_requests").update({ status: "resolved" }).eq("order_id", order.id).eq("status", "open").then((r) => must(r, "revision update")),
    logEvent(order.id, "delivery", a.staff.name, `Delivered version ${version}`),
    notifyOrg(order.orgId, { kind: "delivery", title: "Ready for review", body: `“${order.title}” has been delivered.`, href: `/orders/${order.id}` }),
  ]);
}

const slugify = (name: string) =>
  `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "client"}-${crypto.randomUUID().slice(0, 6)}`;

const ORG_COLORS = ["#2563eb", "#7c3aed", "#16a34a", "#d97706", "#0891b2", "#db2777"];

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
  const me = await requireStaffAuth();
  const demo = isDemoEmail(me.email); // the public demo admin creates sample data only
  const contactName = `${input.firstName} ${input.lastName}`.trim();
  const email = input.email.trim().toLowerCase();
  const sb = await userDb();

  if (input.companyId) {
    const org = isUuid(input.companyId) ? must(await sb.from("organizations").select("*").eq("id", input.companyId).maybeSingle(), "org read") : null;
    if (!org) throw new DataError("Company not found", "not_found");
    const updated = must(
      await adminDb()
        .from("organizations")
        .update({
          ...(contactName ? { contact_name: contactName, contact_email: email || org.contact_email } : {}),
          client_settings: { ...(org.client_settings as Record<string, boolean>), ...input.settings },
        })
        .eq("id", org.id)
        .select("*")
        .single(),
      "org update",
    );
    return toOrg(updated);
  }

  const name = input.companyName || contactName;
  const existing = must(await sb.from("organizations").select("id").ilike("name", name.replace(/[%_]/g, "\\$&")).limit(1), "org read");
  if (existing.length) throw new DataError("A client with that name already exists", "conflict");
  const { count } = await sb.from("organizations").select("id", { count: "exact", head: true });
  const org = must(
    await adminDb()
      .from("organizations")
      .insert({
        name,
        slug: slugify(name),
        logo_color: ORG_COLORS[(count ?? 0) % ORG_COLORS.length],
        industry: "Other",
        contact_name: contactName || name,
        contact_email: email,
        phone: input.phone,
        address: input.address,
        country: input.country,
        client_settings: input.settings,
        is_demo: demo,
      })
      .select("*")
      .single(),
    "org insert",
  );
  // The contact becomes the workspace owner when they sign up with this email.
  if (email) must(await adminDb().from("invitations").insert({ org_id: org.id, email, role: "owner" }), "invite insert");
  return toOrg(org);
}

export async function updateClientSetting(orgId: string, key: string, value: boolean) {
  await requireStaffAuth();
  const sb = await userDb();
  const org = isUuid(orgId) ? must(await sb.from("organizations").select("client_settings").eq("id", orgId).maybeSingle(), "org read") : null;
  if (!org) throw new DataError("Client not found", "not_found");
  must(await adminDb().from("organizations").update({ client_settings: { ...(org.client_settings as Record<string, boolean>), [key]: value } }).eq("id", orgId), "org update");
}

const STAFF_COLORS = ["#0891b2", "#db2777", "#4f46e5", "#16a34a"];

export async function addStaff(input: { name: string; email: string; role: StaffMember["role"]; specialties: ContentTypeId[]; capacityWords: number }) {
  const me = await requireStaffAuth();
  const email = input.email.trim().toLowerCase();
  const [{ count }, profile] = await Promise.all([
    adminDb().from("staff_members").select("id", { count: "exact", head: true }),
    adminDb().from("profiles").select("id").eq("email", email).maybeSingle(),
  ]);
  const res = await adminDb().from("staff_members").insert({
    name: input.name,
    email,
    role: input.role,
    specialties: input.specialties,
    capacity_words: input.capacityWords,
    avatar_color: STAFF_COLORS[(count ?? 0) % STAFF_COLORS.length],
    is_demo: isDemoEmail(me.email),
    // Link straight away if they already have an account (never from the public demo); otherwise on their next sign-in.
    user_id: isDemoEmail(me.email) ? null : (must(profile, "profile read")?.id ?? null),
  });
  if (res.error?.code === "23505") throw new DataError("A staff member with that email exists", "conflict");
  must(res, "staff insert");
}

export async function createInvoice(input: { orgId: string; amountCents: number; dueInDays: number }) {
  await requireStaffAuth();
  const sb = await userDb();
  const org = isUuid(input.orgId) ? must(await sb.from("organizations").select("id").eq("id", input.orgId).maybeSingle(), "org read") : null;
  if (!org) throw new DataError("Client not found", "not_found");
  const due = new Date();
  due.setDate(due.getDate() + input.dueInDays);
  const row = must(
    await adminDb()
      .from("invoices")
      .insert({ number: await nextInvoiceNumber(), org_id: org.id, amount_cents: input.amountCents, status: "open", due_at: due.toISOString() })
      .select("*")
      .single(),
    "invoice insert",
  );
  await notifyOrg(org.id, { kind: "billing", title: `Invoice ${row.number} issued`, body: `${formatCurrency(row.amount_cents)} due in ${input.dueInDays} days.`, href: "/billing" });
  return { id: row.id, number: row.number };
}

export async function setInvoiceStatus(id: string, status: Invoice["status"]) {
  await requireStaffAuth();
  // Prove access through RLS first (the demo admin only sees sample invoices).
  const sb = await userDb();
  const inv = isUuid(id) ? must(await sb.from("invoices").select("id").eq("id", id).maybeSingle(), "invoice read") : null;
  if (!inv) throw new DataError("Invoice not found", "not_found");
  const rows = must(await adminDb().from("invoices").update({ status }).eq("id", inv.id).select("id"), "invoice update");
  if (!rows.length) throw new DataError("Invoice not found", "not_found");
}

export async function updateRates(rates: Partial<Record<ContentTypeId, number>>) {
  await requireStaffAuth();
  const sb = await userDb();
  const row = must(await sb.from("app_settings").select("rates").eq("id", 1).single(), "rates read");
  must(await adminDb().from("app_settings").update({ rates: { ...(row.rates as Record<string, number>), ...rates }, updated_at: now() }).eq("id", 1), "rates update");
}

export async function updateAdminSettings(patch: Partial<{ autoAssign: boolean; overdueAlerts: boolean; staff2fa: boolean }>) {
  await requireStaffAuth();
  must(
    await adminDb()
      .from("app_settings")
      .update({ auto_assign: patch.autoAssign, overdue_alerts: patch.overdueAlerts, staff_2fa: patch.staff2fa, updated_at: now() })
      .eq("id", 1),
    "settings update",
  );
}
