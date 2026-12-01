import { adminDb } from "./support";

/** Delete the throwaway account, its workspace (orders etc. cascade) and the staff notifications its orders created. */
export default async function globalTeardown() {
  const db = adminDb();
  const orgId = process.env.E2E_ORG_ID;
  const userId = process.env.E2E_USER_ID;
  if (orgId) {
    const orders = await db.from("orders").select("id").eq("org_id", orgId);
    const hrefs = (orders.data ?? []).map((o) => `/admin/orders/${o.id}`);
    if (hrefs.length) await db.from("notifications").delete().in("href", hrefs);
    await db.from("organizations").delete().eq("id", orgId);
  }
  if (userId) await db.auth.admin.deleteUser(userId);
}
