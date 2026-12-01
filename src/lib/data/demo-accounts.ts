import "server-only";
import { adminDb, must, now, requireStaffAuth } from "./core";
import { seedSampleData, wipeSampleData } from "./demo";

/**
 * Public demo access for the portfolio site.
 *
 * Two shared accounts, signed in by a button on the landing page. They have
 * NO password: the server mints a one-time magic-link token with the secret
 * key and verifies it immediately, so there's no credential to leak, guess or
 * change. Demo accounts also can't change their email or password (see
 * isDemoEmail checks in the actions/data layer).
 *
 * The demo client owns a sample workspace; the demo admin is a staff admin.
 * Everything visible in the demo is sample data and can be reset.
 */
import { DEMO, type DemoRole } from "./demo-constants";
export { DEMO, isDemoEmail, type DemoRole } from "./demo-constants";

async function ensureUser(email: string, name: string) {
  const db = adminDb();
  const existing = must(await db.from("profiles").select("id").eq("email", email).maybeSingle(), "profile read");
  if (existing) return existing.id;
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw new Error(`Demo user setup failed: ${error.message}`);
  return data.user.id;
}

/** Make sure both demo accounts exist and the demo client has a seeded workspace. Cheap when already set up. */
export async function ensureDemoReady() {
  const db = adminDb();
  const [clientId, adminId] = await Promise.all([ensureUser(DEMO.client.email, DEMO.client.name), ensureUser(DEMO.admin.email, DEMO.admin.name)]);
  must(
    await db
      .from("staff_members")
      .upsert({ email: DEMO.admin.email, name: DEMO.admin.name, role: "admin", user_id: adminId, avatar_color: "#ff3b1f" }, { onConflict: "email" }),
    "demo admin staff",
  );
  const { count } = await db.from("memberships").select("org_id", { count: "exact", head: true }).eq("user_id", clientId);
  if (!count) await rebuildDemo(clientId);
}

/** Wipe all sample data and rebuild the demo workspace from the seed. */
async function rebuildDemo(clientId: string) {
  const db = adminDb();
  await wipeSampleData();
  // Undo common demo-admin edits: pricing/ops settings and writers added without an account.
  must(await db.from("app_settings").update({ rates: {}, auto_assign: false, overdue_alerts: true, staff_2fa: true, updated_at: now() }).eq("id", 1), "settings reset");
  must(await db.from("staff_members").delete().is("user_id", null).eq("is_demo", false), "staff cleanup");
  const adminId = must(await db.from("profiles").select("id").eq("email", DEMO.admin.email).maybeSingle(), "profile read")?.id;
  must(await db.from("notifications").delete().in("user_id", [clientId, adminId].filter(Boolean) as string[]), "notifications reset");

  const org = must(
    await db
      .from("organizations")
      .insert({
        name: "Wavespace",
        slug: `demo-wavespace-${crypto.randomUUID().slice(0, 6)}`,
        plan: "growth",
        balance_cents: 184_000,
        logo_color: "#4f46e5",
        industry: "Agency",
        website: "wavespace.agency",
        contact_name: DEMO.client.name,
        contact_email: DEMO.client.email,
        is_demo: true,
      })
      .select("id")
      .single(),
    "demo workspace",
  );
  must(await db.from("memberships").insert({ org_id: org.id, user_id: clientId, role: "owner" }), "demo membership");
  await seedSampleData(org.id);
}

/** Staff action: reset the public demo to a fresh state. */
export async function resetDemo() {
  await requireStaffAuth();
  const clientId = must(await adminDb().from("profiles").select("id").eq("email", DEMO.client.email).maybeSingle(), "profile read")?.id;
  if (!clientId) return ensureDemoReady();
  await rebuildDemo(clientId);
}

/** One-time sign-in token for a demo account (verified right away by the caller's cookie client). */
export async function demoLoginToken(role: DemoRole) {
  await ensureDemoReady();
  const { data, error } = await adminDb().auth.admin.generateLink({ type: "magiclink", email: DEMO[role].email });
  if (error || !data.properties?.hashed_token) throw new Error(`Demo sign-in failed: ${error?.message ?? "no token"}`);
  return data.properties.hashed_token;
}
