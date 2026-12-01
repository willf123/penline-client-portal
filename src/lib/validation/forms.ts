import { z } from "zod";
import { contentTypeIds } from "./order";

const id = z.string().trim().min(1).max(64);
const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);
const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

export const commentSchema = z.object({
  orderId: id,
  body: z.string().trim().min(1, "Write a message").max(4000, "Keep messages under 4,000 characters"),
});

export const revisionSchema = z.object({
  orderId: id,
  notes: z.string().trim().min(10, "Add at least 10 characters so the writer knows what to change").max(4000),
});

export const profileSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name").max(60),
  lastName: z.string().trim().max(60).default(""),
  email,
  phone: z
    .string()
    .trim()
    .max(32)
    .regex(/^[+\d\s().-]*$/, "Use digits, spaces and + ( ) - only")
    .default(""),
  timezone: z.string().min(1).max(64),
});

export const workspaceSchema = z.object({
  name: z.string().trim().min(2, "Enter your company name").max(80),
  website: optionalText(200),
  industry: z.string().trim().max(40),
  address: optionalText(200),
  instructions: optionalText(2000),
});

export const notificationPrefsSchema = z
  .record(z.string().max(40), z.object({ email: z.boolean(), inApp: z.boolean() }))
  .refine((v) => Object.keys(v).length <= 20, "Too many preferences");

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, "Enter your current password").max(128),
    next: z.string().min(12, "Use at least 12 characters").max(128, "Too long").regex(/[a-z]/i, "Include a letter").regex(/\d/, "Include a number"),
    confirm: z.string().max(128),
  })
  .refine((v) => v.next === v.confirm, { message: "Passwords don't match", path: ["confirm"] })
  .refine((v) => v.next !== v.current, { message: "Choose a different password", path: ["next"] });

export const roleSchema = z.enum(["admin", "member", "viewer"]);

export const inviteSchema = z.object({ email, role: roleSchema });

export const brandProfileSchema = z.object({
  id: id.optional(),
  name: z.string().trim().min(2, "Name your profile").max(80),
  voice: z.string().trim().min(10, "Describe the voice in a sentence or two").max(1000),
  tone: z.array(z.string().max(40)).min(1, "Pick at least one tone").max(6),
  audience: z.string().trim().max(300).default(""),
  dos: z.array(z.string().trim().min(1).max(120)).max(15),
  donts: z.array(z.string().trim().min(1).max(120)).max(15),
  references: z.array(z.string().trim().min(1).max(200)).max(10),
});

export const addFundsSchema = z.object({
  amountCents: z.number().int().min(5_000, "Minimum top-up is $50").max(5_000_000, "Maximum top-up is $50,000"),
});

export const supportSchema = z.object({
  subject: z.string().trim().min(3, "Add a subject").max(140),
  body: z.string().trim().min(10, "Tell us a bit more (10+ characters)").max(4000),
});

/* ---------- admin ---------- */

export const orderStatusSchema = z.enum([
  "draft",
  "submitted",
  "in_progress",
  "in_review",
  "delivered",
  "revision_requested",
  "completed",
  "on_hold",
  "cancelled",
]);

export const adminOrderUpdateSchema = z.object({
  orderId: id,
  status: orderStatusSchema,
  writerId: z.string().max(64).optional(),
  editorId: z.string().max(64).optional(),
});

export const deliverSchema = z.object({
  orderId: id,
  title: z.string().trim().min(2).max(200),
  body: z.string().trim().min(50, "Paste or upload the content (50+ characters)").max(200_000),
  note: optionalText(1000),
});

export const clientSchema = z
  .object({
    firstName: optionalText(60),
    lastName: optionalText(60),
    companyId: z.string().max(64).optional().default(""),
    companyName: optionalText(80),
    email: z.union([email, z.literal("")]).default(""),
    phone: z.string().trim().max(32).regex(/^[+\d\s().-]*$/, "Use digits, spaces and + ( ) - only").default(""),
    dial: z.string().max(4).default("US"),
    address: optionalText(200),
    country: z.string().max(4).default("US"),
    state: optionalText(80),
    postalCode: z.string().trim().max(16).regex(/^[A-Za-z0-9 -]*$/, "Letters, digits and dashes only").default(""),
    settings: z.partialRecord(z.enum(["reminders", "lateFees", "currency", "attachments", "customRate", "discount"]), z.boolean()).default({}),
  })
  .refine((v) => (v.firstName && v.lastName) || v.companyId || v.companyName, {
    message: "Enter first and last name, or a company name",
    path: ["firstName"],
  });

export const staffSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(80),
  email,
  role: z.enum(["admin", "editor", "writer"]),
  specialties: z.array(z.enum(contentTypeIds)).min(1, "Pick at least one specialty"),
  capacityWords: z.number().int().min(1000).max(100_000),
});

export const invoiceSchema = z.object({
  orgId: id,
  amountCents: z.number().int().min(100, "Minimum $1").max(100_000_000),
  dueInDays: z.number().int().min(0).max(120),
});

// partialRecord: zod 4's z.record with an enum key requires every key.
export const ratesSchema = z.partialRecord(
  z.enum(contentTypeIds),
  z.number().min(1, "Minimum $0.01/word").max(500, "Maximum $5.00/word"),
);

export type ProfileInput = z.input<typeof profileSchema>;
export type WorkspaceInput = z.input<typeof workspaceSchema>;
export type BrandProfileInput = z.input<typeof brandProfileSchema>;
export type ClientInput = z.input<typeof clientSchema>;
export type StaffInput = z.input<typeof staffSchema>;

export const workspaceCreateSchema = z.object({
  name: z.string().trim().min(2, "Enter your company name").max(80),
  website: z.string().trim().max(200).default(""),
  industry: z.string().trim().max(60).default(""),
  invites: z.array(z.string().trim().toLowerCase().max(254).email("Enter a valid email").or(z.literal(""))).max(20).default([]),
});
