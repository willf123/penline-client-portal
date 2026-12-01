import "server-only";
import fs from "node:fs";
import path from "node:path";
import { CONTENT_TYPES } from "../catalog";
import type {
  AdminSettings,
  BillingSettings,
  BrandProfile,
  Comment,
  ContentTypeId,
  Deliverable,
  Invoice,
  Notification,
  NotificationPrefs,
  Order,
  OrderEvent,
  Organization,
  ProfileSettings,
  RevisionRequest,
  StaffMember,
  SupportMessage,
  TeamMember,
  WorkspaceSettings,
} from "../types";

/**
 * Phase 2 mock database. In-memory (survives HMR via globalThis) and
 * persisted to .data/mock-db.json so data survives dev-server restarts.
 * Replaced wholesale by Supabase in Phase 3 — nothing outside lib/data imports this.
 */
export interface MockDB {
  version: number;
  currentUserId: string;
  currentOrgId: string;
  organizations: Organization[];
  team: TeamMember[];
  staff: StaffMember[];
  orders: Order[];
  events: OrderEvent[];
  comments: Comment[];
  deliverables: Deliverable[];
  revisions: RevisionRequest[];
  brandProfiles: BrandProfile[];
  invoices: Invoice[];
  notifications: Notification[];
  rates: Record<ContentTypeId, number>;
  profile: ProfileSettings;
  workspace: WorkspaceSettings;
  notificationPrefs: NotificationPrefs;
  billing: BillingSettings;
  admin: AdminSettings;
  support: SupportMessage[];
  nextOrderNumber: number;
  nextInvoiceNumber: number;
}

const DB_VERSION = 2;
// turbopackIgnore: runtime-only path; keeps the build from tracing the whole project.
const FILE = process.env.MOCK_DB_FILE ?? path.join(/* turbopackIgnore: true */ process.cwd(), ".data", "mock-db.json");
const g = globalThis as unknown as { __mockdb?: MockDB };

async function build(): Promise<MockDB> {
  const s = await import("./seed");
  const orders = structuredClone(s.orders);
  return {
    version: DB_VERSION,
    currentUserId: s.currentUser.id,
    currentOrgId: s.currentOrg.id,
    organizations: structuredClone(s.organizations).map((o) => (o.id === "org_1" ? { ...o, settings: { reminders: true } } : o)),
    team: structuredClone(s.team),
    staff: structuredClone(s.staff),
    orders,
    events: orders.flatMap(s.eventsFor),
    comments: orders.flatMap(s.commentsFor),
    deliverables: orders.flatMap(s.deliverablesFor),
    revisions: orders
      .filter((o) => o.status === "revision_requested")
      .map((o) => ({ id: `rev_${o.id}`, orderId: o.id, notes: "Tighten the intro and add a customer quote in section two.", status: "open", createdAt: o.createdAt })),
    brandProfiles: structuredClone(s.brandProfiles),
    invoices: structuredClone(s.invoices),
    notifications: structuredClone(s.notifications),
    rates: Object.fromEntries(CONTENT_TYPES.map((c) => [c.id, c.rateCents])) as Record<ContentTypeId, number>,
    profile: { phone: "", timezone: "America/Los_Angeles" },
    workspace: { website: "wavespace.agency", industry: "agency", address: "169 Rocky River Dr. Fresno, CA 93727", instructions: "" },
    notificationPrefs: {
      delivery: { email: true, inApp: true },
      comment: { email: true, inApp: true },
      status: { email: true, inApp: true },
      billing: { email: true, inApp: true },
      product: { email: false, inApp: true },
    },
    billing: { lowBalanceAlerts: true, autoTopUp: false, invoiceAttachments: false, monthlyBudgetCents: 400_000 },
    admin: { autoAssign: false, overdueAlerts: true, staff2fa: true },
    support: [],
    nextOrderNumber: Math.max(...orders.filter((o) => o.orgId === "org_1").map((o) => o.number)) + 1,
    nextInvoiceNumber: 119,
  };
}

function load(): MockDB | null {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as MockDB;
    return parsed.version === DB_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

export async function getDb(): Promise<MockDB> {
  if (!g.__mockdb) g.__mockdb = load() ?? (await build());
  return g.__mockdb;
}

export function persist() {
  if (!g.__mockdb) return;
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(g.__mockdb));
  } catch {
    // Read-only filesystems (e.g. serverless) keep the in-memory copy only.
  }
}

export async function resetDb() {
  g.__mockdb = await build();
  persist();
}

let seq = 0;
export const uid = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(seq++).toString(36)}`;
