import "server-only";
import { getSession } from "./data";
import { AuthError } from "./actions/run";

/**
 * Authorization guards used by every Server Action.
 * Phase 2: the mock session is always signed in as a staff-enabled owner.
 * Phase 3: these read the Supabase session (getUser/getClaims) and roles; RLS enforces the same rules in the DB.
 */
export async function requireUser() {
  const s = await getSession();
  if (!s?.user) throw new AuthError("Please sign in to continue");
  return s;
}

export async function requireRole(roles: Array<"owner" | "admin" | "member">) {
  const s = await requireUser();
  if (!roles.includes(s.user.role as "owner" | "admin" | "member")) throw new AuthError("You don't have permission to do that");
  return s;
}

export async function requireStaff() {
  const s = await requireUser();
  if (!s.isStaff) throw new AuthError("Staff access only");
  return s;
}
