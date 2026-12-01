import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "../supabase/server";
import { adminClient } from "../supabase/admin";
import type { Database, Tables } from "../supabase/database.types";
import { CONTENT_TYPES } from "../catalog";
import { DEMO } from "./demo-constants";
import type {
  AddOnId,
  BrandProfile,
  Comment,
  ContentTypeId,
  Deliverable,
  Invoice,
  Notification,
  Order,
  OrderEvent,
  Organization,
  QualityTier,
  Priority,
  RevisionRequest,
  Role,
  StaffMember,
  TeamMember,
  Turnaround,
} from "../types";

/* ======================= errors ======================= */

export class DataError extends Error {
  constructor(
    message: string,
    public code: "not_found" | "forbidden" | "invalid_state" | "conflict" | "rate_limited" = "invalid_state",
  ) {
    super(message);
  }
}

/**
 * Fixed-window rate limit shared across server instances (Postgres function
 * rate_limit_hit, service_role only). Returns false when over the limit.
 * Fails open on a database error: rate limiting must never take the app down.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const { data, error } = await adminClient().rpc("rate_limit_hit", { p_key: key, p_limit: limit, p_window_seconds: windowSeconds });
  if (error) {
    console.error("rate limit check failed", error.message);
    return true;
  }
  return data;
}

/**
 * Gate for every write (run() calls it after the role check):
 *  - Revocation: getClaims() trusts any unexpired JWT, so a signed-out or deleted
 *    user's token would keep working for up to an hour. getUser() asks the auth
 *    server, which rejects ended sessions and deleted users immediately.
 *  - Throttle: 60 writes per user per minute.
 */
export async function guardWrite(userId: string) {
  const [session, allowed] = await Promise.all([
    userDb().then((sb) => sb.auth.getUser()),
    rateLimit(`write:${userId}`, 60, 60),
  ]);
  if (session.error || session.data.user?.id !== userId) throw new DataError("Your session has ended. Please sign in again.", "forbidden");
  if (!allowed) throw new DataError("You're going a bit fast. Wait a moment and try again.", "rate_limited");
}

/** Throw on unexpected database errors (bugs/outages surface to the error boundary). */
type DbError = { message: string; code?: string };
export function must<R extends { data: unknown; error: DbError | null }>(res: R, what = "query"): Extract<R, { error: null }>["data"] {
  if (res.error) {
    if (res.error.code === "23505") throw new DataError("That already exists", "conflict");
    throw new Error(`Database ${what} failed: ${res.error.message}`);
  }
  return res.data as Extract<R, { error: null }>["data"];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/* ======================= clients ======================= */

/** User-scoped client (RLS applies). Calls connection() so pages stay dynamic. */
export async function userDb() {
  await connection();
  return createClient();
}
export const adminDb = adminClient;

/* ======================= row mappers ======================= */

type Row<T extends keyof Database["public"]["Tables"]> = Tables<T>;

export const toOrder = (r: Row<"orders">): Order => ({
  id: r.id,
  number: r.number,
  orgId: r.org_id,
  title: r.title,
  contentType: r.content_type as ContentTypeId,
  status: r.status,
  wordCount: r.word_count,
  quantity: r.quantity,
  turnaround: r.turnaround as Turnaround,
  tier: r.tier as QualityTier,
  addOns: r.add_ons as AddOnId[],
  priority: r.priority as Priority,
  keywords: r.keywords,
  tone: r.tone,
  audience: r.audience,
  brief: r.brief,
  brandProfileId: r.brand_profile_id ?? undefined,
  writerId: r.writer_id ?? undefined,
  editorId: r.editor_id ?? undefined,
  priceCents: r.price_cents,
  createdAt: r.created_at,
  dueAt: r.due_at,
  deliveredAt: r.delivered_at ?? undefined,
  progress: r.progress,
});

export const toOrg = (r: Row<"organizations">): Organization => ({
  id: r.id,
  name: r.name,
  slug: r.slug,
  plan: r.plan as Organization["plan"],
  balanceCents: r.balance_cents,
  logoColor: r.logo_color,
  industry: r.industry,
  createdAt: r.created_at,
  contact: { id: `contact_${r.id}`, name: r.contact_name || r.name, email: r.contact_email, avatarColor: "#71717a" },
  status: r.status as Organization["status"],
  phone: r.phone || undefined,
  address: r.address || undefined,
  country: r.country || undefined,
  settings: (r.client_settings ?? {}) as Organization["settings"],
  isDemo: r.is_demo,
});

export const toStaff = (r: Row<"staff_members">, activeOrders = 0): StaffMember => ({
  id: r.id,
  name: r.name,
  email: r.email,
  avatarColor: r.avatar_color,
  role: r.role,
  specialties: r.specialties as ContentTypeId[],
  activeOrders,
  capacityWords: r.capacity_words,
  rating: Number(r.rating),
});

export const toComment = (r: Row<"comments">): Comment => ({
  id: r.id,
  orderId: r.order_id,
  author: { id: r.author_id ?? r.id, name: r.author_name, email: "", avatarColor: r.author_color },
  isStaff: r.is_staff,
  body: r.body,
  at: r.created_at,
});

export const toDeliverable = (r: Row<"deliverables">): Deliverable => ({
  id: r.id,
  orderId: r.order_id,
  version: r.version,
  title: r.title,
  wordCount: r.word_count,
  excerpt: r.excerpt,
  deliveredAt: r.delivered_at,
  format: r.format as Deliverable["format"],
  body: r.body,
  note: r.note ?? undefined,
});

export const toEvent = (r: Row<"order_events">): OrderEvent => ({
  id: r.id,
  orderId: r.order_id,
  type: r.type as OrderEvent["type"],
  actor: r.actor,
  message: r.message,
  at: r.created_at,
});

export const toRevision = (r: Row<"revision_requests">): RevisionRequest => ({
  id: r.id,
  orderId: r.order_id,
  deliverableId: r.deliverable_id ?? undefined,
  notes: r.notes,
  status: r.status as RevisionRequest["status"],
  createdAt: r.created_at,
});

export const toInvoice = (r: Row<"invoices">): Invoice => ({
  id: r.id,
  number: r.number,
  orgId: r.org_id,
  amountCents: r.amount_cents,
  status: r.status as Invoice["status"],
  issuedAt: r.issued_at,
  dueAt: r.due_at,
  orderIds: r.order_ids,
});

export const toBrand = (r: Row<"brand_profiles">): BrandProfile => ({
  id: r.id,
  name: r.name,
  voice: r.voice,
  tone: r.tone,
  audience: r.audience,
  dos: r.dos,
  donts: r.donts,
  references: r.refs,
  isDefault: r.is_default,
  updatedAt: r.updated_at,
});

export const toNotification = (r: Row<"notifications">): Notification => ({
  id: r.id,
  title: r.title,
  body: r.body,
  at: r.created_at,
  read: r.read_at !== null,
  href: r.href,
  kind: r.kind as Notification["kind"],
  audience: r.audience as Notification["audience"],
});

/* ======================= session ======================= */

export interface Auth {
  userId: string;
  email: string;
  /** The signed-in person, with their role in the current org. */
  user: TeamMember;
  profile: Row<"profiles"> | null;
  /** Current workspace (first membership), or null before onboarding. */
  org: Organization | null;
  isStaff: boolean;
  staff: StaffMember | null;
  /** Company name typed at sign-up (pre-fills onboarding). */
  company: string;
}

/**
 * Who is signing in, read from the verified JWT (getClaims validates the
 * signature) and then RLS-scoped tables. Memoized per request.
 */
export const getAuth = cache(async (): Promise<Auth | null> => {
  const sb = await userDb();
  const { data } = await sb.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return null;
  const email = String(data.claims.email ?? "");
  const meta = (data.claims.user_metadata ?? {}) as Record<string, unknown>;

  const [profileRes, membershipsRes, staffRes] = await Promise.all([
    sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
    sb.from("memberships").select("role, created_at, organizations(*)").eq("user_id", uid).order("created_at"),
    sb.from("staff_members").select("*").eq("user_id", uid).maybeSingle(),
  ]);
  const profile = must(profileRes, "profile read");
  const memberships = must(membershipsRes, "membership read");
  const staffRow = must(staffRes, "staff read");

  const first = memberships.find((m) => m.organizations);
  const org = first?.organizations ? toOrg(first.organizations) : null;
  const user: TeamMember = {
    id: uid,
    name: profile?.full_name || staffRow?.name || email.split("@")[0],
    email: profile?.email || email,
    avatarColor: profile?.avatar_color ?? "#4f46e5",
    role: (first?.role ?? "viewer") as Role,
    status: "active",
  };
  return { userId: uid, email, user, profile, org, isStaff: Boolean(staffRow), staff: staffRow ? toStaff(staffRow) : null, company: typeof meta.company === "string" ? meta.company : "" };
});

/**
 * Session for the client portal: signed in AND in a workspace.
 * Redirects to sign-in / onboarding otherwise (proxy.ts already handles the
 * signed-out case with a real 307; this is the authoritative check).
 */
export async function getSession() {
  const a = await getAuth();
  if (!a) redirect("/sign-in");
  if (!a.org) redirect("/onboarding");
  return a as Auth & { org: Organization };
}

/** For mutations: same as getSession but throws instead of redirecting when there's no workspace. */
export async function requireOrgAuth() {
  const a = await getAuth();
  if (!a) throw new DataError("Please sign in to continue", "forbidden");
  if (!a.org) throw new DataError("Create a workspace first", "forbidden");
  return a as Auth & { org: Organization };
}

export async function requireStaffAuth() {
  const a = await getAuth();
  if (!a?.isStaff || !a.staff) throw new DataError("Staff access only", "forbidden");
  return a as Auth & { staff: StaffMember };
}

/* ======================= rates ======================= */

export const DEFAULT_RATES = Object.fromEntries(CONTENT_TYPES.map((c) => [c.id, c.rateCents])) as Record<ContentTypeId, number>;

export async function getRates(): Promise<Record<ContentTypeId, number>> {
  const sb = await userDb();
  const row = must(await sb.from("app_settings").select("rates").eq("id", 1).maybeSingle(), "rates read");
  const stored = (row?.rates ?? {}) as Partial<Record<ContentTypeId, number>>;
  return { ...DEFAULT_RATES, ...stored };
}

/* ======================= side effects (server-only writes) ======================= */

export const now = () => new Date().toISOString();

export async function logEvent(orderId: string, type: OrderEvent["type"], actor: string, message: string) {
  must(await adminDb().from("order_events").insert({ order_id: orderId, type, actor, message }), "event insert");
}

type NotifyInput = Pick<Notification, "kind" | "title" | "body" | "href">;

/** In-app notification for every member of an org (respecting their in-app prefs). */
export async function notifyOrg(orgId: string, n: NotifyInput) {
  const rows = must(await adminDb().from("memberships").select("user_id, profiles(notification_prefs)").eq("org_id", orgId), "members read");
  const recipients = rows.filter((r) => {
    const prefs = (r.profiles?.notification_prefs ?? {}) as Record<string, { inApp?: boolean }>;
    return prefs[n.kind]?.inApp !== false;
  });
  if (!recipients.length) return;
  must(await adminDb().from("notifications").insert(recipients.map((r) => ({ ...n, user_id: r.user_id, audience: "client" }))), "notify org");
}

/**
 * In-app notification for staff with an account. Activity in sample (demo)
 * workspaces only notifies the demo admin; real activity only real staff.
 */
export async function notifyStaff(n: NotifyInput, demo = false) {
  let q = adminDb().from("staff_members").select("user_id").not("user_id", "is", null);
  q = demo ? q.eq("email", DEMO.admin.email) : q.neq("email", DEMO.admin.email);
  const rows = must(await q, "staff read");
  if (!rows.length) return;
  must(await adminDb().from("notifications").insert(rows.map((r) => ({ ...n, user_id: r.user_id!, audience: "staff" }))), "notify staff");
}
