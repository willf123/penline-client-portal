import "server-only";
import { getAuth } from "./data";
import { AuthError } from "./actions/run";
import type { Role } from "./types";

/**
 * Authorization guards used by every Server Action and route handler.
 * Identity comes from the verified Supabase JWT (getClaims) plus RLS-scoped
 * membership/staff rows. RLS enforces the same tenant rules in the database.
 */
export async function requireUser() {
  const a = await getAuth();
  if (!a) throw new AuthError("Please sign in to continue");
  return a;
}

/** Caller must be in a workspace with one of these roles. */
export async function requireRole(roles: Array<Exclude<Role, "viewer">>) {
  const a = await requireUser();
  if (!a.org) throw new AuthError("Create a workspace first");
  if (!roles.includes(a.user.role as Exclude<Role, "viewer">)) throw new AuthError("You don't have permission to do that");
  return a;
}

export async function requireStaff() {
  const a = await requireUser();
  if (!a.isStaff) throw new AuthError("Staff access only");
  return a;
}
