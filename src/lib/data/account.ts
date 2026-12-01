import "server-only";
import type { User } from "@supabase/supabase-js";
import { DataError, adminDb, getAuth, must, notifyStaff, now } from "./core";

/**
 * Runs after every successful sign-in, from the password action and the
 * /auth/callback + /auth/confirm routes. Only acts on a CONFIRMED email, so
 * nobody can claim a staff seat or an invitation by signing up with an
 * address they don't own.
 *   - Links a staff_members row with this email to the account.
 *   - Bootstraps the first staff admin from ADMIN_EMAIL (server env).
 *   - Accepts pending workspace invitations for this email.
 * Returns where to send the user next.
 */
export async function afterSignIn(user: User): Promise<"/dashboard" | "/onboarding" | "/admin"> {
  const db = adminDb();
  const email = user.email?.toLowerCase();
  if (email && user.email_confirmed_at) {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (adminEmail && email === adminEmail) {
      const name = String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? "") || email.split("@")[0];
      must(
        await db
          .from("staff_members")
          .upsert({ email, name, role: "admin", user_id: user.id, avatar_color: "#ff3b1f", is_demo: false }, { onConflict: "email", ignoreDuplicates: false }),
        "admin bootstrap",
      );
    } else {
      // Never link a staff row created from the public demo: anyone can add any email there.
      must(await db.from("staff_members").update({ user_id: user.id }).eq("email", email).is("user_id", null).eq("is_demo", false), "staff link");
    }

    // Same for invitations into demo workspaces (the demo client and demo admin can create those).
    const invites = must(await db.from("invitations").select("*, organizations!inner(is_demo)").eq("email", email).eq("organizations.is_demo", false), "invites read");
    if (invites.length) {
      must(
        await db.from("memberships").upsert(
          invites.map((i) => ({ org_id: i.org_id, user_id: user.id, role: i.role })),
          { onConflict: "org_id,user_id", ignoreDuplicates: true },
        ),
        "invite accept",
      );
      must(await db.from("invitations").delete().in("id", invites.map((i) => i.id)), "invite cleanup");
    }
  }
  must(await db.from("profiles").update({ last_active_at: now() }).eq("id", user.id), "profile touch");

  const [{ count }, staff] = await Promise.all([
    db.from("memberships").select("org_id", { count: "exact", head: true }).eq("user_id", user.id),
    db.from("staff_members").select("id").eq("user_id", user.id).maybeSingle(),
  ]);
  if (count) return "/dashboard";
  return staff.data ? "/admin" : "/onboarding";
}

const slugify = (name: string) =>
  `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "workspace"}-${crypto.randomUUID().slice(0, 6)}`;

/** Onboarding: create the caller's workspace (they become its owner) and invite teammates. */
export async function createWorkspace(input: { name: string; website: string; industry: string; invites: string[] }) {
  const a = await getAuth();
  if (!a) throw new DataError("Please sign in to continue", "forbidden");
  if (a.org) return { orgId: a.org.id, invited: 0 };

  const db = adminDb();
  const org = must(
    await db
      .from("organizations")
      .insert({
        name: input.name,
        slug: slugify(input.name),
        website: input.website,
        industry: input.industry,
        contact_name: a.user.name,
        contact_email: a.email,
      })
      .select("id, name")
      .single(),
    "workspace insert",
  );
  must(await db.from("memberships").insert({ org_id: org.id, user_id: a.userId, role: "owner" }), "owner insert");

  const emails = [...new Set(input.invites.map((e) => e.trim().toLowerCase()))].filter((e) => e && e !== a.email.toLowerCase());
  if (emails.length) {
    must(await db.from("invitations").insert(emails.map((email) => ({ org_id: org.id, email, role: "member" as const, invited_by: a.userId }))), "invites insert");
  }
  await notifyStaff({ kind: "status", title: "New client workspace", body: `${org.name} just signed up.`, href: `/admin/clients/${org.id}` });
  return { orgId: org.id, invited: emails.length };
}

/** Accept invitations for an already signed-in user (e.g. invited after their last sign-in). */
export async function acceptPendingInvites() {
  const a = await getAuth();
  if (!a) return false;
  const sb = adminDb();
  const { data } = await sb.auth.admin.getUserById(a.userId);
  if (!data.user) return false;
  const next = await afterSignIn(data.user);
  return next === "/dashboard"; // i.e. they now belong to a workspace
}
