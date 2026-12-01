import "server-only";
import { STATUSES } from "../catalog";
import { estimateDueDate, quote } from "../pricing";
import type { BrandProfile, Order, OrderStatus, Role } from "../types";
import type { OrderInput } from "../validation/order";
import { formatCurrency } from "../utils";
import { isDemoEmail } from "./demo-accounts";
import {
  DataError,
  adminDb,
  getAuth,
  getRates,
  isUuid,
  logEvent,
  must,
  notifyOrg,
  notifyStaff,
  now,
  requireOrgAuth,
  requireStaffAuth,
  toBrand,
  toOrder,
  userDb,
} from "./core";

/**
 * Client mutations. Pattern for each one:
 *   1. requireOrgAuth(): the caller and their workspace.
 *   2. Prove access by reading the target through the user's RLS client,
 *      scoped to the current workspace.
 *   3. Write with the server-only admin client, conditioned on the expected
 *      state (e.g. `status = 'delivered'`), so concurrent requests can't race.
 */

/** Read an order of the caller's current workspace through RLS, or throw not_found. */
async function requireClientOrder(id: string) {
  const s = await requireOrgAuth();
  if (!isUuid(id)) throw new DataError("Order not found", "not_found");
  const sb = await userDb();
  const row = must(await sb.from("orders").select("*").eq("id", id).eq("org_id", s.org.id).maybeSingle(), "order read");
  if (!row) throw new DataError("Order not found", "not_found");
  return { s, order: toOrder(row) };
}

/** Conditional status transition. Fails cleanly if the order moved on in the meantime. */
async function transition(id: string, from: OrderStatus[], to: OrderStatus, patch: Record<string, unknown> = {}) {
  const rows = must(
    await adminDb()
      .from("orders")
      .update({ status: to, progress: STATUSES[to].progress, ...patch })
      .eq("id", id)
      .in("status", from)
      .select("id"),
    "status update",
  );
  if (!rows.length) throw new DataError("This order changed in the meantime. Refresh and try again.", "conflict");
}

async function ownBrandProfileId(orgId: string, id?: string) {
  if (!id || !isUuid(id)) return null;
  const sb = await userDb();
  const row = must(await sb.from("brand_profiles").select("id").eq("id", id).eq("org_id", orgId).maybeSingle(), "brand read");
  return row?.id ?? null;
}

/* ======================= orders ======================= */

export async function createOrder(input: OrderInput): Promise<Order> {
  const s = await requireOrgAuth();
  const [rates, brandProfileId] = await Promise.all([getRates(), ownBrandProfileId(s.org.id, input.brandProfileId)]);
  // Never trust a client price: recompute from server-side rates.
  const priceCents = quote(input, rates).totalCents;
  const row = must(
    await adminDb()
      .from("orders")
      .insert({
        org_id: s.org.id,
        created_by: s.userId,
        title: input.title,
        content_type: input.contentType,
        status: "submitted",
        word_count: input.wordCount,
        quantity: input.quantity,
        turnaround: input.turnaround,
        tier: input.tier,
        add_ons: input.addOns,
        priority: input.priority,
        keywords: input.keywords,
        tone: input.tone,
        audience: input.audience ?? "",
        brief: input.brief + (input.references ? `\n\nReferences:\n${input.references}` : ""),
        brand_profile_id: brandProfileId,
        price_cents: priceCents,
        progress: STATUSES.submitted.progress,
        due_at: estimateDueDate(input.turnaround).toISOString(),
      })
      .select("*")
      .single(),
    "order insert",
  );
  const order = toOrder(row);
  await Promise.all([
    logEvent(order.id, "created", s.user.name, "Order placed"),
    notifyStaff({ kind: "status", title: `New order from ${s.org.name}`, body: `“${order.title}” needs a writer.`, href: `/admin/orders/${order.id}` }, s.org.isDemo),
  ]);
  return order;
}

export async function duplicateOrder(id: string) {
  const { s, order: src } = await requireClientOrder(id);
  const rates = await getRates();
  const row = must(
    await adminDb()
      .from("orders")
      .insert({
        org_id: s.org.id,
        created_by: s.userId,
        title: `${src.title} (copy)`.slice(0, 200),
        content_type: src.contentType,
        status: "draft",
        word_count: src.wordCount,
        quantity: src.quantity,
        turnaround: src.turnaround,
        tier: src.tier,
        add_ons: src.addOns,
        priority: src.priority,
        keywords: src.keywords,
        tone: src.tone,
        audience: src.audience,
        brief: src.brief,
        brand_profile_id: src.brandProfileId ?? null,
        price_cents: quote(src, rates).totalCents,
        progress: 0,
        due_at: estimateDueDate(src.turnaround).toISOString(),
      })
      .select("*")
      .single(),
    "order insert",
  );
  await logEvent(row.id, "created", s.user.name, `Duplicated from #${src.number}`);
  return toOrder(row);
}

export async function submitDraft(id: string) {
  const { s, order } = await requireClientOrder(id);
  if (order.status !== "draft") throw new DataError("Only drafts can be submitted");
  await transition(id, ["draft"], "submitted", { created_at: now(), due_at: estimateDueDate(order.turnaround).toISOString() });
  await Promise.all([
    logEvent(id, "status", s.user.name, "Order submitted"),
    notifyStaff({ kind: "status", title: `New order from ${s.org.name}`, body: `“${order.title}” needs a writer.`, href: `/admin/orders/${id}` }, s.org.isDemo),
  ]);
}

export async function cancelOrder(id: string) {
  const { s, order } = await requireClientOrder(id);
  const cancellable: OrderStatus[] = ["draft", "submitted", "on_hold"];
  if (!cancellable.includes(order.status)) throw new DataError("This order is already in production. Contact support to cancel.");
  await transition(id, cancellable, "cancelled");
  await Promise.all([
    logEvent(id, "status", s.user.name, "Order cancelled"),
    notifyStaff({ kind: "status", title: "Order cancelled", body: `#${order.number} “${order.title}”`, href: `/admin/orders/${id}` }, s.org.isDemo),
  ]);
}

export async function approveOrder(id: string) {
  const { s, order } = await requireClientOrder(id);
  if (order.status !== "delivered") throw new DataError("Only delivered orders can be approved");
  await transition(id, ["delivered"], "completed");
  await Promise.all([
    adminDb().from("revision_requests").update({ status: "resolved" }).eq("order_id", id).then((r) => must(r, "revision update")),
    logEvent(id, "status", s.user.name, "Approved & completed"),
    notifyStaff({ kind: "status", title: "Order approved", body: `#${order.number} “${order.title}” was approved.`, href: `/admin/orders/${id}` }, s.org.isDemo),
  ]);
}

export async function requestRevision(id: string, notes: string) {
  const { s, order } = await requireClientOrder(id);
  if (order.status !== "delivered") throw new DataError("Revisions can only be requested on delivered work");
  await transition(id, ["delivered"], "revision_requested");
  const latest = must(
    await adminDb().from("deliverables").select("id").eq("order_id", id).order("version", { ascending: false }).limit(1).maybeSingle(),
    "deliverable read",
  );
  await Promise.all([
    adminDb().from("revision_requests").insert({ order_id: id, deliverable_id: latest?.id ?? null, notes }).then((r) => must(r, "revision insert")),
    logEvent(id, "revision", s.user.name, "Requested a revision"),
    notifyStaff({ kind: "status", title: "Revision requested", body: notes.slice(0, 120), href: `/admin/orders/${id}` }, s.org.isDemo),
  ]);
}

/** Comment on an order, as the client (current workspace) or as staff (any order). */
export async function addComment(orderId: string, body: string, as: "client" | "staff") {
  let author: { id: string; name: string; color: string };
  let order: Order;
  let demo = false;
  if (as === "client") {
    const r = await requireClientOrder(orderId);
    order = r.order;
    author = { id: r.s.userId, name: r.s.user.name, color: r.s.user.avatarColor };
    demo = !!r.s.org.isDemo;
  } else {
    const a = await requireStaffAuth();
    if (!isUuid(orderId)) throw new DataError("Order not found", "not_found");
    const sb = await userDb();
    const row = must(await sb.from("orders").select("*").eq("id", orderId).maybeSingle(), "order read");
    if (!row) throw new DataError("Order not found", "not_found");
    order = toOrder(row);
    author = { id: a.userId, name: a.staff.name, color: a.staff.avatarColor };
  }
  must(
    await adminDb().from("comments").insert({ order_id: order.id, author_id: author.id, author_name: author.name, author_color: author.color, is_staff: as === "staff", body }),
    "comment insert",
  );
  if (as === "staff") {
    await notifyOrg(order.orgId, { kind: "comment", title: `New message from ${author.name}`, body: `“${body.slice(0, 80)}”`, href: `/orders/${order.id}` });
  } else {
    await notifyStaff({ kind: "comment", title: `Client message on #${order.number}`, body: `“${body.slice(0, 80)}”`, href: `/admin/orders/${order.id}` }, demo);
  }
}

/* ======================= notifications ======================= */

export async function markNotificationsRead(ids: string[] | "all", audience: "client" | "staff" = "client") {
  const a = await getAuth();
  if (!a) throw new DataError("Please sign in to continue", "forbidden");
  let q = adminDb().from("notifications").update({ read_at: now() }).eq("user_id", a.userId).eq("audience", audience).is("read_at", null);
  if (ids !== "all") {
    const valid = ids.filter(isUuid);
    if (!valid.length) return;
    q = q.in("id", valid);
  }
  must(await q, "notifications update");
}

/* ======================= account & workspace ======================= */

export async function updateProfile(input: { firstName: string; lastName: string; email: string; phone: string; timezone: string }) {
  const a = await getAuth();
  if (!a) throw new DataError("Please sign in to continue", "forbidden");
  must(
    await adminDb()
      .from("profiles")
      .update({ full_name: `${input.firstName} ${input.lastName}`.trim(), phone: input.phone, timezone: input.timezone })
      .eq("id", a.userId),
    "profile update",
  );
  // Email changes go through Supabase Auth, which emails a confirmation link first.
  if (input.email.toLowerCase() !== a.email.toLowerCase()) {
    if (isDemoEmail(a.email)) throw new DataError("The demo account's email can't be changed");
    const sb = await userDb();
    const { error } = await sb.auth.updateUser({ email: input.email });
    if (error) throw new DataError(error.message);
    return { emailPending: true };
  }
  return { emailPending: false };
}

export async function updateWorkspace(input: { name: string; website: string; industry: string; address: string; instructions: string }) {
  const s = await requireOrgAuth();
  must(
    await adminDb()
      .from("organizations")
      .update({ name: input.name, website: input.website, industry: input.industry, address: input.address, instructions: input.instructions })
      .eq("id", s.org.id),
    "workspace update",
  );
}

export async function updateNotificationPrefs(prefs: Record<string, { email: boolean; inApp: boolean }>) {
  const a = await getAuth();
  if (!a) throw new DataError("Please sign in to continue", "forbidden");
  const current = (a.profile?.notification_prefs ?? {}) as Record<string, { email: boolean; inApp: boolean }>;
  must(await adminDb().from("profiles").update({ notification_prefs: { ...current, ...prefs } }).eq("id", a.userId), "prefs update");
}

export async function updateBillingSettings(patch: Partial<{ lowBalanceAlerts: boolean; autoTopUp: boolean; invoiceAttachments: boolean }>) {
  const s = await requireOrgAuth();
  const sb = await userDb();
  const row = must(await sb.from("organizations").select("billing").eq("id", s.org.id).single(), "billing read");
  must(await adminDb().from("organizations").update({ billing: { ...(row.billing as Record<string, unknown>), ...patch } }).eq("id", s.org.id), "billing update");
}

async function nextInvoiceNumber() {
  return must(await adminDb().rpc("next_invoice_number"), "invoice number");
}

/** Mock billing: no payment provider yet, so "adding funds" records a paid invoice. */
export async function addFunds(amountCents: number) {
  const s = await requireOrgAuth();
  const balance = s.org.balanceCents + amountCents;
  must(await adminDb().from("organizations").update({ balance_cents: balance }).eq("id", s.org.id), "balance update");
  must(
    await adminDb().from("invoices").insert({ number: await nextInvoiceNumber(), org_id: s.org.id, amount_cents: amountCents, status: "paid" }),
    "invoice insert",
  );
  await notifyOrg(s.org.id, { kind: "billing", title: "Funds added", body: `${formatCurrency(amountCents)} added to your balance.`, href: "/billing" });
  return balance;
}

export { nextInvoiceNumber };

/* ======================= team ======================= */

export async function inviteMember(email: string, role: Exclude<Role, "owner">) {
  const s = await requireOrgAuth();
  const address = email.trim().toLowerCase();
  const sb = await userDb();
  const members = must(await sb.from("memberships").select("profiles(email)").eq("org_id", s.org.id), "team read");
  if (members.some((m) => m.profiles?.email.toLowerCase() === address)) throw new DataError("That person is already on your team", "conflict");
  must(
    await adminDb().from("invitations").upsert({ org_id: s.org.id, email: address, role, invited_by: s.userId }, { onConflict: "org_id,email" }),
    "invite insert",
  );
}

/** Team member ids are user ids; pending invitations are "invite:<uuid>". */
function parseMemberId(id: string) {
  if (id.startsWith("invite:")) {
    const inviteId = id.slice(7);
    if (!isUuid(inviteId)) throw new DataError("Member not found", "not_found");
    return { kind: "invite" as const, id: inviteId };
  }
  if (!isUuid(id)) throw new DataError("Member not found", "not_found");
  return { kind: "member" as const, id };
}

export async function changeMemberRole(memberId: string, role: Exclude<Role, "owner">) {
  const s = await requireOrgAuth();
  const target = parseMemberId(memberId);
  const sb = await userDb();
  if (target.kind === "invite") {
    const rows = must(await adminDb().from("invitations").update({ role }).eq("id", target.id).eq("org_id", s.org.id).select("id"), "invite update");
    if (!rows.length) throw new DataError("Member not found", "not_found");
    return;
  }
  const m = must(await sb.from("memberships").select("role").eq("org_id", s.org.id).eq("user_id", target.id).maybeSingle(), "member read");
  if (!m) throw new DataError("Member not found", "not_found");
  if (m.role === "owner") throw new DataError("The owner's role can't be changed", "forbidden");
  must(await adminDb().from("memberships").update({ role }).eq("org_id", s.org.id).eq("user_id", target.id), "member update");
}

export async function removeMember(memberId: string) {
  const s = await requireOrgAuth();
  const target = parseMemberId(memberId);
  if (target.kind === "invite") {
    const rows = must(await adminDb().from("invitations").delete().eq("id", target.id).eq("org_id", s.org.id).select("id"), "invite delete");
    if (!rows.length) throw new DataError("Member not found", "not_found");
    return;
  }
  const sb = await userDb();
  const m = must(await sb.from("memberships").select("role").eq("org_id", s.org.id).eq("user_id", target.id).maybeSingle(), "member read");
  if (!m) throw new DataError("Member not found", "not_found");
  if (m.role === "owner") throw new DataError("The owner can't be removed", "forbidden");
  must(await adminDb().from("memberships").delete().eq("org_id", s.org.id).eq("user_id", target.id), "member delete");
}

/* ======================= brand profiles ======================= */

type BrandInput = Omit<BrandProfile, "id" | "isDefault" | "updatedAt"> & { id?: string };

export async function saveBrandProfile(input: BrandInput): Promise<BrandProfile> {
  const s = await requireOrgAuth();
  const values = { name: input.name, voice: input.voice, tone: input.tone, audience: input.audience, dos: input.dos, donts: input.donts, refs: input.references, updated_at: now() };
  if (input.id) {
    const id = await ownBrandProfileId(s.org.id, input.id);
    if (!id) throw new DataError("Profile not found", "not_found");
    return toBrand(must(await adminDb().from("brand_profiles").update(values).eq("id", id).select("*").single(), "brand update"));
  }
  const sb = await userDb();
  const { count } = await sb.from("brand_profiles").select("id", { count: "exact", head: true }).eq("org_id", s.org.id);
  return toBrand(must(await adminDb().from("brand_profiles").insert({ ...values, org_id: s.org.id, is_default: !count }).select("*").single(), "brand insert"));
}

export async function setDefaultBrandProfile(id: string) {
  const s = await requireOrgAuth();
  const own = await ownBrandProfileId(s.org.id, id);
  if (!own) throw new DataError("Profile not found", "not_found");
  must(await adminDb().from("brand_profiles").update({ is_default: false }).eq("org_id", s.org.id).neq("id", own), "brand update");
  must(await adminDb().from("brand_profiles").update({ is_default: true }).eq("id", own), "brand update");
}

export async function deleteBrandProfile(id: string) {
  const s = await requireOrgAuth();
  const sb = await userDb();
  if (!isUuid(id)) throw new DataError("Profile not found", "not_found");
  const bp = must(await sb.from("brand_profiles").select("id, is_default").eq("id", id).eq("org_id", s.org.id).maybeSingle(), "brand read");
  if (!bp) throw new DataError("Profile not found", "not_found");
  must(await adminDb().from("brand_profiles").delete().eq("id", bp.id), "brand delete"); // orders.brand_profile_id → null via FK
  if (bp.is_default) {
    const next = must(await adminDb().from("brand_profiles").select("id").eq("org_id", s.org.id).order("created_at").limit(1).maybeSingle(), "brand read");
    if (next) must(await adminDb().from("brand_profiles").update({ is_default: true }).eq("id", next.id), "brand update");
  }
}

/* ======================= support ======================= */

export async function createSupportMessage(subject: string, body: string) {
  const s = await requireOrgAuth();
  must(await adminDb().from("support_messages").insert({ org_id: s.org.id, user_id: s.userId, subject, body }), "support insert");
  await notifyStaff({ kind: "comment", title: `Support: ${subject}`, body: body.slice(0, 100), href: "/admin" }, s.org.isDemo);
}
