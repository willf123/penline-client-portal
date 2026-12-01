"use server";

import { z } from "zod";
import * as data from "../data";
import { requireStaff } from "../auth";
import { run } from "./run";
import {
  adminOrderUpdateSchema,
  clientSchema,
  commentSchema,
  deliverSchema,
  invoiceSchema,
  orderStatusSchema,
  ratesSchema,
  staffSchema,
} from "../validation/forms";

const staff = { authorize: async () => void (await requireStaff()) };

export async function adminUpdateOrderAction(input: unknown) {
  return run(adminOrderUpdateSchema, input, (v) => data.adminUpdateOrder(v), staff);
}

export async function adminSetStatusAction(orderId: string, status: string) {
  return run(z.object({ orderId: z.string().min(1), status: orderStatusSchema }), { orderId, status }, (v) => data.adminSetStatus(v.orderId, v.status), staff);
}

export async function deliverOrderAction(input: unknown) {
  return run(deliverSchema, input, (v) => data.deliverOrder(v), staff);
}

export async function staffCommentAction(input: unknown) {
  return run(commentSchema, input, (v) => data.addComment(v.orderId, v.body, "staff"), staff);
}

export async function createClientAction(input: unknown) {
  return run(clientSchema, input, async (v) => (await data.createClient(v)).id, staff);
}

export async function updateClientSettingAction(orgId: string, key: string, value: boolean) {
  const schema = z.object({
    orgId: z.string().min(1),
    key: z.enum(["reminders", "lateFees", "currency", "attachments", "customRate", "discount"]),
    value: z.boolean(),
  });
  return run(schema, { orgId, key, value }, (v) => data.updateClientSetting(v.orgId, v.key, v.value), staff);
}

export async function addStaffAction(input: unknown) {
  return run(staffSchema, input, (v) => data.addStaff(v), staff);
}

export async function createInvoiceAction(input: unknown) {
  return run(invoiceSchema, input, async (v) => (await data.createInvoice(v)).id, staff);
}

export async function setInvoiceStatusAction(id: string, status: string) {
  return run(z.object({ id: z.string().min(1), status: z.enum(["paid", "open", "overdue", "void"]) }), { id, status }, (v) => data.setInvoiceStatus(v.id, v.status), staff);
}

export async function updateRatesAction(input: unknown) {
  return run(ratesSchema, input, (v) => data.updateRates(v), staff);
}

export async function updateAdminSettingsAction(input: unknown) {
  const schema = z.object({ autoAssign: z.boolean(), overdueAlerts: z.boolean(), staff2fa: z.boolean() }).partial();
  return run(schema, input, (v) => data.updateAdminSettings(v), staff);
}

export async function markStaffNotificationsReadAction(ids: string[] | "all") {
  const schema = z.object({ ids: z.union([z.literal("all"), z.array(z.string().max(64)).max(200)]) });
  return run(schema, { ids }, (v) => data.markNotificationsRead(v.ids, "staff"), staff);
}

export async function loadSampleDataAction() {
  return run(z.object({}), {}, () => data.loadSampleData(), staff);
}

export async function resetDemoAction() {
  return run(z.object({}), {}, () => data.resetDemo(), staff);
}

export async function removeSampleDataAction() {
  return run(z.object({}), {}, () => data.removeSampleData(), staff);
}
