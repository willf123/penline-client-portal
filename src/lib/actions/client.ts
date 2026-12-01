"use server";

import { z } from "zod";
import * as data from "../data";
import { requireRole, requireUser } from "../auth";
import { run } from "./run";
import { createClient } from "../supabase/server";
import { orderSchema } from "../validation/order";
import {
  addFundsSchema,
  brandProfileSchema,
  commentSchema,
  inviteSchema,
  notificationPrefsSchema,
  passwordChangeSchema,
  profileSchema,
  revisionSchema,
  roleSchema,
  supportSchema,
  workspaceCreateSchema,
  workspaceSchema,
} from "../validation/forms";

const idOnly = z.object({ id: z.string().min(1).max(64) });
const ordering = { authorize: async () => void (await requireRole(["owner", "admin", "member"])) };
const managing = { authorize: async () => void (await requireRole(["owner", "admin"])) };
const signedIn = { authorize: async () => void (await requireUser()) };

/* ---------- orders ---------- */

export async function createOrderAction(input: unknown) {
  return run(orderSchema, input, async (v) => {
    const o = await data.createOrder(v);
    return { id: o.id, number: o.number };
  }, ordering);
}

export async function duplicateOrderAction(id: string) {
  return run(idOnly, { id }, async (v) => {
    const o = await data.duplicateOrder(v.id);
    return { id: o.id };
  }, ordering);
}

export async function submitDraftAction(id: string) {
  return run(idOnly, { id }, (v) => data.submitDraft(v.id), ordering);
}

export async function cancelOrderAction(id: string) {
  return run(idOnly, { id }, (v) => data.cancelOrder(v.id), ordering);
}

export async function approveOrderAction(id: string) {
  return run(idOnly, { id }, (v) => data.approveOrder(v.id), ordering);
}

export async function requestRevisionAction(input: unknown) {
  return run(revisionSchema, input, (v) => data.requestRevision(v.orderId, v.notes), ordering);
}

export async function addCommentAction(input: unknown) {
  return run(commentSchema, input, (v) => data.addComment(v.orderId, v.body, "client"), signedIn);
}

/* ---------- notifications ---------- */

export async function markNotificationsReadAction(ids: string[] | "all") {
  const schema = z.object({ ids: z.union([z.literal("all"), z.array(z.string().max(64)).max(200)]) });
  return run(schema, { ids }, (v) => data.markNotificationsRead(v.ids, "client"), signedIn);
}

/* ---------- account & workspace ---------- */

export async function updateProfileAction(input: unknown) {
  return run(profileSchema, input, (v) => data.updateProfile(v), signedIn);
}

export async function updateWorkspaceAction(input: unknown) {
  return run(workspaceSchema, input, (v) => data.updateWorkspace(v), managing);
}

export async function updateNotificationPrefsAction(input: unknown) {
  return run(notificationPrefsSchema, input, (v) => data.updateNotificationPrefs(v), signedIn);
}

export async function changePasswordAction(input: unknown) {
  return run(passwordChangeSchema, input, async (v) => {
    const a = await requireUser();
    if (data.isDemoEmail(a.email)) throw new data.DataError("The demo account's password can't be changed");
    const sb = await createClient();
    // Re-authenticate with the current password before changing it.
    const check = await sb.auth.signInWithPassword({ email: a.email, password: v.current });
    if (check.error) throw new data.DataError("Your current password is incorrect");
    const { error } = await sb.auth.updateUser({ password: v.next });
    if (error) throw new data.DataError(error.message);
  }, signedIn);
}

/* ---------- onboarding ---------- */

export async function createWorkspaceAction(input: unknown) {
  return run(workspaceCreateSchema, input, (v) => data.createWorkspace(v), signedIn);
}

/* ---------- team ---------- */

export async function inviteMemberAction(input: unknown) {
  return run(inviteSchema, input, (v) => data.inviteMember(v.email, v.role), managing);
}

export async function changeMemberRoleAction(id: string, role: string) {
  return run(z.object({ id: z.string().min(1), role: roleSchema }), { id, role }, (v) => data.changeMemberRole(v.id, v.role), managing);
}

export async function removeMemberAction(id: string) {
  return run(idOnly, { id }, (v) => data.removeMember(v.id), managing);
}

/* ---------- brand ---------- */

export async function saveBrandProfileAction(input: unknown) {
  return run(brandProfileSchema, input, async (v) => (await data.saveBrandProfile(v)).id, ordering);
}

export async function setDefaultBrandProfileAction(id: string) {
  return run(idOnly, { id }, (v) => data.setDefaultBrandProfile(v.id), ordering);
}

export async function deleteBrandProfileAction(id: string) {
  return run(idOnly, { id }, (v) => data.deleteBrandProfile(v.id), managing);
}

/* ---------- billing (mock) ---------- */

export async function addFundsAction(input: unknown) {
  return run(addFundsSchema, input, (v) => data.addFunds(v.amountCents), managing);
}

export async function updateBillingSettingsAction(input: unknown) {
  const schema = z
    .object({ lowBalanceAlerts: z.boolean(), autoTopUp: z.boolean(), invoiceAttachments: z.boolean() })
    .partial();
  return run(schema, input, (v) => data.updateBillingSettings(v), managing);
}

/* ---------- support ---------- */

export async function sendSupportMessageAction(input: unknown) {
  return run(supportSchema, input, (v) => data.createSupportMessage(v.subject, v.body), signedIn);
}
