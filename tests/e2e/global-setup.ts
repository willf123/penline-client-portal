import { adminDb } from "./support";

/** A confirmed client account that owns a fresh, empty workspace. */
export default async function globalSetup() {
  const db = adminDb();
  // Local runs all come from the loopback address; start each run with fresh auth/demo throttles.
  if (!process.env.E2E_BASE_URL) {
    const keys = ["signin", "signup", "email", "demo"].flatMap((s) => ["::1", "127.0.0.1", "::ffff:127.0.0.1", "local"].map((ip) => `${s}:${ip}`));
    await db.from("rate_limits").delete().in("key", keys);
  }
  const run = crypto.randomUUID().slice(0, 8);
  const email = `e2e-${run}@example.com`;
  const password = `E2e-${crypto.randomUUID()}-9`;

  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Casey Tester" } });
  if (error) throw error;
  const org = await db
    .from("organizations")
    .insert({ name: `E2E Studio ${run}`, slug: `e2e-${run}`, contact_name: "Casey Tester", contact_email: email })
    .select("id")
    .single();
  if (org.error) throw org.error;
  const member = await db.from("memberships").insert({ org_id: org.data.id, user_id: data.user.id, role: "owner" });
  if (member.error) throw member.error;

  // Read by the tests and by global-teardown (same process tree).
  process.env.E2E_EMAIL = email;
  process.env.E2E_PASSWORD = password;
  process.env.E2E_USER_ID = data.user.id;
  process.env.E2E_ORG_ID = org.data.id;
}
