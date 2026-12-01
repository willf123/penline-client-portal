import "server-only";
import { STATUSES } from "../catalog";
import { DataError, adminDb, must, requireStaffAuth } from "./core";
import { isDemoEmail } from "./demo-constants";

/** The shared demo admin may reset the demo, but not load/remove sample data for everyone. */
async function requireRealStaff() {
  const a = await requireStaffAuth();
  if (isDemoEmail(a.email)) throw new DataError("Not available in the demo. Use “Reset demo data” instead.", "forbidden");
  return a;
}
import { toExcerpt } from "./text";

/**
 * Staff-only: load (or remove) sample data so the portal and admin area can be
 * explored without real clients. Every row it creates is tagged is_demo; child
 * rows (events, comments, deliverables, revisions) cascade from orders/orgs.
 *  - 6 demo client organizations with orders
 *  - 6 demo staff writers/editors
 *  - sample orders, brand profiles and invoices in YOUR workspace (if you have one)
 */
export async function loadSampleData() {
  const a = await requireRealStaff();
  const existing = must(await adminDb().from("organizations").select("id").eq("is_demo", true).limit(1), "demo check");
  if (existing.length) return { created: false };
  await seedSampleData(a.org?.id ?? null);
  return { created: true };
}

/**
 * Inserts the sample dataset. `ownOrgId` receives the "main" sample client's
 * orders, brand profiles and invoices (null = create a "Wavespace (sample)" org).
 * Internal: callers must authorize first.
 */
export async function seedSampleData(ownOrgId: string | null) {
  // The seed spaces events out from each order's creation date; never let one land in the future.
  const cutoff = Date.now() - 5 * 60_000;
  const past = (iso: string) => (Date.parse(iso) > cutoff ? new Date(cutoff).toISOString() : iso);
  const db = adminDb();
  const seed = await import("../demo/seed");
  const a = { org: ownOrgId ? { id: ownOrgId } : null };

  // Staff
  const staffMap = new Map<string, string>();
  for (const s of seed.staff) {
    const email = `demo+${s.email.split("@")[0]}@example.com`;
    const row = must(
      await db
        .from("staff_members")
        .upsert(
          { email, name: s.name, role: s.role, specialties: s.specialties, capacity_words: s.capacityWords, rating: s.rating, avatar_color: s.avatarColor, is_demo: true },
          { onConflict: "email" },
        )
        .select("id")
        .single(),
      "demo staff",
    );
    staffMap.set(s.id, row.id);
  }

  // Organizations: org_1 maps to the caller's own workspace (when they have one)
  const orgMap = new Map<string, string>();
  if (a.org) orgMap.set("org_1", a.org.id);
  for (const o of seed.organizations) {
    if (orgMap.has(o.id)) continue;
    const row = must(
      await db
        .from("organizations")
        .insert({
          name: o.id === "org_1" ? `${o.name} (sample)` : o.name,
          slug: `demo-${o.slug}-${crypto.randomUUID().slice(0, 6)}`,
          plan: o.plan,
          status: o.status,
          balance_cents: o.balanceCents,
          logo_color: o.logoColor,
          industry: o.industry,
          contact_name: o.contact.name,
          contact_email: o.contact.email,
          is_demo: true,
          created_at: o.createdAt,
        })
        .select("id")
        .single(),
      "demo org",
    );
    orgMap.set(o.id, row.id);
  }

  // Brand profiles (workspace org_1); the sample default only wins in a workspace that has none.
  const { count: brandCount } = await db.from("brand_profiles").select("id", { count: "exact", head: true }).eq("org_id", orgMap.get("org_1")!);
  const hasBrandProfiles = Boolean(brandCount);
  const brandMap = new Map<string, string>();
  for (const b of seed.brandProfiles) {
    const row = must(
      await db
        .from("brand_profiles")
        .insert({
          org_id: orgMap.get("org_1")!,
          name: b.name,
          voice: b.voice,
          tone: b.tone,
          audience: b.audience,
          dos: b.dos,
          donts: b.donts,
          refs: b.references,
          is_default: b.isDefault && !hasBrandProfiles,
          is_demo: true,
          updated_at: b.updatedAt,
        })
        .select("id")
        .single(),
      "demo brand",
    );
    brandMap.set(b.id, row.id);
  }

  // Orders + children
  const orders = seed.orders.map((o) => ({ src: o, id: crypto.randomUUID() }));
  must(
    await db.from("orders").insert(
      orders.map(({ src: o, id }) => ({
        id,
        org_id: orgMap.get(o.orgId)!,
        title: o.title,
        content_type: o.contentType,
        status: o.status,
        word_count: o.wordCount,
        quantity: o.quantity,
        turnaround: o.turnaround,
        tier: o.tier,
        add_ons: o.addOns,
        priority: o.priority,
        keywords: o.keywords,
        tone: o.tone,
        audience: o.audience,
        brief: o.brief,
        brand_profile_id: o.orgId === "org_1" && o.brandProfileId ? (brandMap.get(o.brandProfileId) ?? null) : null,
        writer_id: o.writerId ? (staffMap.get(o.writerId) ?? null) : null,
        editor_id: o.editorId ? (staffMap.get(o.editorId) ?? null) : null,
        price_cents: o.priceCents,
        progress: STATUSES[o.status].progress,
        is_demo: true,
        created_at: o.createdAt,
        due_at: o.dueAt,
        delivered_at: o.deliveredAt ? past(o.deliveredAt) : null,
      })),
    ),
    "demo orders",
  );

  const idOf = new Map(orders.map((o) => [o.src.id, o.id]));
  const events = seed.orders.flatMap(seed.eventsFor).map((e) => ({ order_id: idOf.get(e.orderId)!, type: e.type, actor: e.actor, message: e.message, created_at: past(e.at) }));
  const comments = seed.orders.flatMap(seed.commentsFor).map((c) => ({
    order_id: idOf.get(c.orderId)!,
    author_name: c.author.name,
    author_color: c.author.avatarColor,
    is_staff: c.isStaff,
    body: c.body,
    created_at: past(c.at),
  }));
  const deliverables = seed.orders.flatMap(seed.deliverablesFor).map((d) => ({
    order_id: idOf.get(d.orderId)!,
    version: d.version,
    title: d.title,
    word_count: d.wordCount,
    excerpt: toExcerpt(d.body),
    body: d.body,
    format: d.format,
    delivered_at: past(d.deliveredAt),
  }));
  const revisions = seed.orders
    .filter((o) => o.status === "revision_requested")
    .map((o) => ({ order_id: idOf.get(o.id)!, notes: "Tighten the intro and add a customer quote in section two.", created_at: o.createdAt }));
  await Promise.all([
    db.from("order_events").insert(events).then((r) => must(r, "demo events")),
    db.from("comments").insert(comments).then((r) => must(r, "demo comments")),
    db.from("deliverables").insert(deliverables).then((r) => must(r, "demo deliverables")),
    revisions.length ? db.from("revision_requests").insert(revisions).then((r) => must(r, "demo revisions")) : null,
  ]);

  // Invoices (workspace org_1)
  must(
    await db.from("invoices").insert(
      seed.invoices.map((inv, i) => ({
        number: `DEMO-${crypto.randomUUID().slice(0, 4).toUpperCase()}-${String(i + 1).padStart(2, "0")}`,
        org_id: orgMap.get("org_1")!,
        amount_cents: inv.amountCents,
        status: inv.status,
        issued_at: inv.issuedAt,
        due_at: inv.dueAt,
        is_demo: true,
      })),
    ),
    "demo invoices",
  );
  return { created: true };
}

export async function removeSampleData() {
  await requireRealStaff();
  await wipeSampleData();
}

/** Internal: delete every is_demo row. Callers must authorize first. */
export async function wipeSampleData() {
  const db = adminDb();
  // Orders first (they reference demo staff), then everything else tagged is_demo.
  must(await db.from("orders").delete().eq("is_demo", true), "demo orders delete");
  must(await db.from("invoices").delete().eq("is_demo", true), "demo invoices delete");
  must(await db.from("brand_profiles").delete().eq("is_demo", true), "demo brands delete");
  must(await db.from("organizations").delete().eq("is_demo", true), "demo orgs delete");
  must(await db.from("staff_members").delete().eq("is_demo", true), "demo staff delete");
}
