import { quote } from "../pricing";
import { sampleBody } from "./content";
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
  OrderStatus,
  Organization,
  Person,
  StaffMember,
  TeamMember,
  Turnaround,
} from "../types";

/* ---------- deterministic helpers ---------- */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261130);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];

/** Anchor at UTC midnight today so server & client agree within a day. */
const TODAY = (() => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
})();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (dayOffset: number, hour = 10) => new Date(TODAY + dayOffset * DAY + hour * HOUR).toISOString();

/* ---------- people ---------- */

const COLORS = ["#ff3b1f", "#2563eb", "#7c3aed", "#16a34a", "#d97706", "#0891b2", "#db2777", "#4f46e5"];

export const currentUser: TeamMember = {
  id: "u_1",
  name: "Alex Morgan",
  email: "alex@wavespace.agency",
  avatarColor: "#4f46e5",
  role: "owner",
  status: "active",
  lastActive: at(0, 9),
};

export const team: TeamMember[] = [
  currentUser,
  { id: "u_2", name: "Priya Shah", email: "priya@wavespace.agency", avatarColor: COLORS[1], role: "admin", status: "active", lastActive: at(-1, 16) },
  { id: "u_3", name: "Daniel Okafor", email: "daniel@wavespace.agency", avatarColor: COLORS[2], role: "member", status: "active", lastActive: at(-2, 11) },
  { id: "u_4", name: "Sofia Lindqvist", email: "sofia@wavespace.agency", avatarColor: COLORS[3], role: "viewer", status: "active", lastActive: at(-6, 14) },
  { id: "u_5", name: "marcus@wavespace.agency", email: "marcus@wavespace.agency", avatarColor: COLORS[4], role: "member", status: "invited" },
];

export const staff: StaffMember[] = [
  { id: "s_1", name: "Hannah Reed", email: "hannah@penline.co", avatarColor: COLORS[0], role: "admin", specialties: ["seo_article", "blog_post"], activeOrders: 3, capacityWords: 12000, rating: 4.9 },
  { id: "s_2", name: "Jonah Patel", email: "jonah@penline.co", avatarColor: COLORS[5], role: "editor", specialties: ["whitepaper", "case_study"], activeOrders: 6, capacityWords: 30000, rating: 4.8 },
  { id: "s_3", name: "Maya Chen", email: "maya@penline.co", avatarColor: COLORS[6], role: "writer", specialties: ["blog_post", "seo_article", "social_posts"], activeOrders: 4, capacityWords: 15000, rating: 4.9 },
  { id: "s_4", name: "Leo Martins", email: "leo@penline.co", avatarColor: COLORS[7], role: "writer", specialties: ["landing_page", "email_sequence"], activeOrders: 5, capacityWords: 10000, rating: 4.7 },
  { id: "s_5", name: "Grace Owusu", email: "grace@penline.co", avatarColor: COLORS[3], role: "writer", specialties: ["whitepaper", "case_study", "seo_article"], activeOrders: 2, capacityWords: 14000, rating: 5.0 },
  { id: "s_6", name: "Tom Becker", email: "tom@penline.co", avatarColor: COLORS[1], role: "writer", specialties: ["product_descriptions", "social_posts"], activeOrders: 3, capacityWords: 9000, rating: 4.6 },
];

/* ---------- organizations ---------- */

const contact = (name: string, email: string, i: number): Person => ({ id: `c_${i}`, name, email, avatarColor: COLORS[i % COLORS.length] });

export const organizations: Organization[] = [
  { id: "org_1", name: "Wavespace", slug: "wavespace", plan: "growth", balanceCents: 184_000, logoColor: "#4f46e5", industry: "Agency", createdAt: at(-210), contact: contact("Alex Morgan", "alex@wavespace.agency", 0), status: "active", settings: {} },
  { id: "org_2", name: "Northwind Health", slug: "northwind", plan: "scale", balanceCents: 512_000, logoColor: "#0891b2", industry: "Healthcare", createdAt: at(-340), contact: contact("Rachel Kim", "rachel@northwind.health", 1), status: "active", settings: {} },
  { id: "org_3", name: "Lumen Finance", slug: "lumen", plan: "growth", balanceCents: 96_500, logoColor: "#16a34a", industry: "Fintech", createdAt: at(-150), contact: contact("Ethan Brooks", "ethan@lumen.finance", 2), status: "active", settings: {} },
  { id: "org_4", name: "Atlas Outdoor", slug: "atlas", plan: "starter", balanceCents: 22_000, logoColor: "#d97706", industry: "E-commerce", createdAt: at(-90), contact: contact("Chloe Martin", "chloe@atlasoutdoor.com", 3), status: "active", settings: {} },
  { id: "org_5", name: "Kite Robotics", slug: "kite", plan: "scale", balanceCents: 740_000, logoColor: "#7c3aed", industry: "SaaS", createdAt: at(-400), contact: contact("Noah Fischer", "noah@kiterobotics.io", 4), status: "active", settings: {} },
  { id: "org_6", name: "Bloom & Co", slug: "bloom", plan: "starter", balanceCents: 0, logoColor: "#db2777", industry: "Beauty", createdAt: at(-60), contact: contact("Isla Turner", "isla@bloomandco.com", 5), status: "paused", settings: {} },
  { id: "org_7", name: "Meridian Legal", slug: "meridian", plan: "growth", balanceCents: 130_000, logoColor: "#0a0a0a", industry: "Legal", createdAt: at(-260), contact: contact("Oliver Grant", "oliver@meridianlegal.com", 6), status: "active", settings: {} },
];

export const currentOrg = organizations[0];

/* ---------- orders ---------- */

const TITLES: Array<[string, ContentTypeId]> = [
  ["The 2027 Guide to Remote Team Rituals", "blog_post"],
  ["How to Choose a CRM for a 20-Person Agency", "seo_article"],
  ["Spring Launch — Homepage Hero & Features", "landing_page"],
  ["Onboarding Drip: First 14 Days", "email_sequence"],
  ["Winter Collection Product Copy (24 SKUs)", "product_descriptions"],
  ["LinkedIn Thought-Leadership Pack — December", "social_posts"],
  ["State of AI in Creative Agencies", "whitepaper"],
  ["How Kite Cut Onboarding Time by 40%", "case_study"],
  ["10 Email Subject Lines That Actually Get Opened", "blog_post"],
  ["Headless CMS vs Traditional CMS: A Buyer's Guide", "seo_article"],
  ["Pricing Page Rewrite", "landing_page"],
  ["Re-engagement Campaign for Dormant Users", "email_sequence"],
  ["What Is Programmatic SEO? (And When to Use It)", "seo_article"],
  ["Behind the Brand: Our Design Process", "blog_post"],
  ["Agency Growth Benchmarks Report", "whitepaper"],
  ["Customer Story: Lumen Finance", "case_study"],
  ["Holiday Gift Guide Product Blurbs", "product_descriptions"],
  ["Webinar Promo Posts — Q1", "social_posts"],
  ["The Freelancer's Guide to Retainers", "blog_post"],
  ["Local SEO Checklist for Multi-Location Brands", "seo_article"],
  ["Product Hunt Launch Page", "landing_page"],
  ["Abandoned Cart Recovery Sequence", "email_sequence"],
  ["Accessibility in Web Design: Why It Matters", "blog_post"],
  ["Content Ops Playbook", "whitepaper"],
  ["The Hidden Cost of Bad Copy", "blog_post"],
  ["Comparison: Notion vs Confluence for Agencies", "seo_article"],
  ["Black Friday Landing Page", "landing_page"],
  ["Monthly Newsletter — January", "email_sequence"],
];

const KEYWORDS = ["content strategy", "agency growth", "remote work", "saas marketing", "seo", "crm", "email marketing", "conversion", "brand voice", "b2b"];
const TONES_ = ["Professional", "Friendly", "Conversational", "Authoritative"];
const AUDIENCES = ["Marketing managers at mid-size B2B companies", "Agency founders", "Ops leaders", "Ecommerce shoppers 25–45", "Technical decision makers"];

const STATUS_PLAN: OrderStatus[] = [
  "delivered", "in_progress", "in_review", "submitted", "completed", "in_progress", "delivered", "revision_requested",
  "completed", "completed", "in_progress", "submitted", "in_review", "completed", "draft", "completed",
  "on_hold", "completed", "in_progress", "completed", "completed", "cancelled", "completed", "completed",
  "completed", "in_review", "completed", "completed",
];

const PROGRESS: Record<OrderStatus, number> = {
  draft: 0, submitted: 10, in_progress: 45, in_review: 75, delivered: 95, revision_requested: 80, completed: 100, on_hold: 20, cancelled: 0,
};

function makeOrder(i: number, orgId: string, numberBase: number): Order {
  const [title, type] = TITLES[i % TITLES.length];
  const status = STATUS_PLAN[i % STATUS_PLAN.length];
  const turnaround: Turnaround = pick(["standard", "standard", "standard", "express", "rush"] as const);
  const tier = rand() > 0.7 ? "premium" : "standard";
  const quantity = type === "product_descriptions" ? 24 : type === "social_posts" ? 10 : type === "email_sequence" ? 1 : 1;
  const wordCount =
    { blog_post: 1200, seo_article: 2000, landing_page: 900, email_sequence: 2200, product_descriptions: 150, social_posts: 120, whitepaper: 4500, case_study: 1400 }[type] +
    Math.round(rand() * 4) * 100;
  const addOns: AddOnId[] = (["seo_optimization", "meta_description", "image_sourcing", "cms_upload"] as const).filter(() => rand() > 0.6);
  const ageDays = i * 4 + Math.floor(rand() * 3);
  const createdAt = at(-ageDays, 9 + (i % 7));
  const dueOffset = -ageDays + ({ standard: 9, express: 4, rush: 2 } as const)[turnaround];
  const q = quote({ contentType: type, wordCount, quantity, turnaround, tier, addOns });
  const writer = staff[2 + (i % 4)];
  return {
    id: `ord_${numberBase + i}`,
    number: numberBase + i,
    orgId,
    title,
    contentType: type,
    status,
    wordCount,
    quantity,
    turnaround,
    tier,
    addOns,
    priority: i % 5 === 0 ? "high" : i % 3 === 0 ? "low" : "normal",
    keywords: [pick(KEYWORDS), pick(KEYWORDS)].filter((v, idx, a) => a.indexOf(v) === idx),
    tone: pick(TONES_),
    audience: pick(AUDIENCES),
    brief:
      "Cover the topic end-to-end for a reader who is evaluating options. Open with a sharp hook, use concrete examples and data where possible, and close with a clear call-to-action pointing to our demo page. Avoid jargon; keep paragraphs short and scannable.",
    brandProfileId: "bp_1",
    writerId: status === "draft" || status === "submitted" ? undefined : writer.id,
    editorId: ["in_review", "delivered", "completed", "revision_requested"].includes(status) ? staff[1].id : undefined,
    priceCents: q.totalCents,
    createdAt,
    dueAt: at(dueOffset < -ageDays + 1 ? dueOffset : dueOffset, 17),
    deliveredAt: ["delivered", "completed"].includes(status) ? at(dueOffset - 1, 15) : undefined,
    progress: PROGRESS[status],
  };
}

export const orders: Order[] = [
  ...Array.from({ length: 28 }, (_, i) => makeOrder(i, "org_1", 1042)),
  ...organizations.slice(1).flatMap((org, oi) =>
    Array.from({ length: 5 + (oi % 3) * 2 }, (_, i) => makeOrder(i + oi * 3 + 1, org.id, 2000 + oi * 100)),
  ),
];

// Make open orders feel current: due dates in the near future, so the demo isn't a wall of overdue work.
// Staggered per client; one org keeps a single overdue order so the "at risk" metric still has something to show.
const openIndex = new Map<string, number>();
orders
  .filter((o) => !["completed", "cancelled", "draft"].includes(o.status))
  .forEach((o) => {
    const i = openIndex.get(o.orgId) ?? 0;
    openIndex.set(o.orgId, i + 1);
    const offset = o.orgId === "org_1" ? 0 : 1 + (o.number % 3);
    o.dueAt = at(1 + i * 2 + offset, 17);
    o.createdAt = at(-3 - i * 2, 10);
    if (o.deliveredAt) o.deliveredAt = at(-1, 15);
  });
const overdue = orders.find((o) => o.orgId !== "org_1" && ["submitted", "in_progress"].includes(o.status));
if (overdue) overdue.dueAt = at(-1, 17);

/* ---------- events, comments, deliverables ---------- */

export function eventsFor(order: Order): OrderEvent[] {
  const ev: OrderEvent[] = [{ id: `${order.id}_e0`, orderId: order.id, type: "created", actor: currentUser.name, message: "Order placed", at: order.createdAt }];
  const created = new Date(order.createdAt).getTime();
  const step = (n: number) => new Date(created + n * 20 * HOUR).toISOString();
  const writer = staff.find((s) => s.id === order.writerId);
  if (order.status !== "draft" && order.status !== "submitted") {
    ev.push({ id: `${order.id}_e1`, orderId: order.id, type: "assigned", actor: "Hannah Reed", message: `Assigned to ${writer?.name ?? "a writer"}`, at: step(1) });
    ev.push({ id: `${order.id}_e2`, orderId: order.id, type: "status", actor: writer?.name ?? "Writer", message: "Writing started", at: step(1.4) });
  }
  if (["in_review", "delivered", "completed", "revision_requested"].includes(order.status)) {
    ev.push({ id: `${order.id}_e3`, orderId: order.id, type: "status", actor: "Jonah Patel", message: "Draft moved to editing", at: step(3) });
  }
  if (["delivered", "completed", "revision_requested"].includes(order.status)) {
    ev.push({ id: `${order.id}_e4`, orderId: order.id, type: "delivery", actor: "Jonah Patel", message: "Delivered version 1", at: step(4) });
  }
  if (order.status === "revision_requested") {
    ev.push({ id: `${order.id}_e5`, orderId: order.id, type: "revision", actor: currentUser.name, message: "Requested a revision", at: step(5) });
  }
  if (order.status === "completed") {
    ev.push({ id: `${order.id}_e6`, orderId: order.id, type: "status", actor: currentUser.name, message: "Approved & completed", at: step(5) });
  }
  return ev.reverse();
}

export function commentsFor(order: Order): Comment[] {
  if (order.status === "draft") return [];
  const created = new Date(order.createdAt).getTime();
  const c = (n: number) => new Date(created + n * HOUR).toISOString();
  const writer = staff.find((s) => s.id === order.writerId) ?? staff[0];
  return [
    { id: `${order.id}_c1`, orderId: order.id, author: currentUser, isStaff: false, body: "Please lean into practical examples — our readers are hands-on. Happy to share internal data if useful.", at: c(2) },
    { id: `${order.id}_c2`, orderId: order.id, author: writer, isStaff: true, body: "Thanks Alex! That would be great — even rough numbers help. I'll outline first and share the structure before drafting.", at: c(5) },
    ...(order.progress >= 75
      ? [{ id: `${order.id}_c3`, orderId: order.id, author: staff[1], isStaff: true, body: "Editing pass done. Tightened the intro and added two pull quotes. Ready for your eyes.", at: c(70) }]
      : []),
  ];
}

export function deliverablesFor(order: Order): Deliverable[] {
  if (!["delivered", "completed", "revision_requested"].includes(order.status)) return [];
  return [
    {
      id: `${order.id}_d1`,
      orderId: order.id,
      version: 1,
      title: order.title,
      wordCount: order.wordCount * order.quantity + 37,
      excerpt:
        "Every team says they value clear communication — few build the rituals to make it happen. In this guide we break down the habits high-performing teams use to stay aligned without drowning in meetings…",
      deliveredAt: order.deliveredAt ?? order.createdAt,
      format: "docx",
      body: sampleBody(order.title, order.keywords),
    },
  ];
}

/* ---------- brand profiles ---------- */

export const brandProfiles: BrandProfile[] = [
  {
    id: "bp_1",
    name: "Wavespace — Primary",
    voice: "Confident, clear and quietly witty. We sound like a senior strategist explaining something over coffee — never salesy, never stiff.",
    tone: ["Professional", "Conversational"],
    audience: "Marketing leads and founders at 10–200 person B2B companies.",
    dos: ["Use concrete examples", "Short paragraphs", "Active voice", "Cite sources"],
    donts: ["Buzzwords like 'synergy'", "Exclamation marks", "Passive voice", "Clickbait headlines"],
    references: ["wavespace.agency/blog", "wavespace.agency/about"],
    isDefault: true,
    updatedAt: at(-12),
  },
  {
    id: "bp_2",
    name: "Wavespace — Social",
    voice: "Punchy and human. Lead with a point of view, end with a question.",
    tone: ["Friendly", "Playful"],
    audience: "LinkedIn followers: marketers, designers and founders.",
    dos: ["Hook in first line", "One idea per post", "Line breaks for rhythm"],
    donts: ["Hashtag walls", "Engagement bait"],
    references: ["linkedin.com/company/wavespace"],
    isDefault: false,
    updatedAt: at(-40),
  },
];

/* ---------- invoices ---------- */

export const invoices: Invoice[] = Array.from({ length: 9 }, (_, i) => {
  const status: Invoice["status"] = i === 0 ? "open" : i === 3 ? "void" : "paid";
  return {
    id: `inv_${i + 1}`,
    number: `INV-2026-${String(118 - i).padStart(4, "0")}`,
    orgId: "org_1",
    amountCents: [248_000, 192_500, 310_000, 45_000, 176_400, 220_000, 98_000, 264_800, 150_000][i],
    status,
    issuedAt: at(-i * 30 - 2),
    dueAt: at(-i * 30 + 12),
    orderIds: [],
  };
});

/* ---------- notifications ---------- */

export const notifications: Notification[] = [
  { id: "n_1", kind: "delivery", title: "Ready for review", body: "“The 2027 Guide to Remote Team Rituals” has been delivered.", at: at(0, 8), read: false, href: "/orders/ord_1042" },
  { id: "n_2", kind: "comment", title: "New comment from Maya Chen", body: "“I'll outline first and share the structure…”", at: at(-1, 15), read: false, href: "/orders/ord_1043" },
  { id: "n_3", kind: "status", title: "Moved to editing", body: "“Spring Launch — Homepage Hero & Features” is with our editors.", at: at(-1, 10), read: true, href: "/orders/ord_1044" },
  { id: "n_4", kind: "billing", title: "Invoice INV-2026-0118 issued", body: "$2,480.00 due in 12 days.", at: at(-2, 9), read: true, href: "/billing" },
];

/* ---------- analytics ---------- */

export const wordsByMonth = (() => {
  const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const base = [18400, 22100, 19800, 26500, 31200, 34800];
  return months.map((m, i) => ({ month: m, words: base[i], orders: Math.round(base[i] / 1900) }));
})();
