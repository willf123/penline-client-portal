export type ContentTypeId =
  | "blog_post"
  | "seo_article"
  | "landing_page"
  | "email_sequence"
  | "product_descriptions"
  | "social_posts"
  | "whitepaper"
  | "case_study";

export type OrderStatus =
  | "draft"
  | "submitted"
  | "in_progress"
  | "in_review"
  | "delivered"
  | "revision_requested"
  | "completed"
  | "on_hold"
  | "cancelled";

export type Turnaround = "standard" | "express" | "rush";
export type QualityTier = "standard" | "premium";
export type Priority = "low" | "normal" | "high";
export type AddOnId = "seo_optimization" | "meta_description" | "image_sourcing" | "cms_upload";

export type Role = "owner" | "admin" | "member" | "viewer";
export type StaffRole = "admin" | "editor" | "writer";

export interface Person {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: "starter" | "growth" | "scale";
  balanceCents: number;
  logoColor: string;
  industry: string;
  createdAt: string;
  contact: Person;
  status: "active" | "paused" | "churned";
  phone?: string;
  address?: string;
  country?: string;
  settings: Partial<Record<ClientSettingKey, boolean>>;
  /** Sample data (public demo). */
  isDemo?: boolean;
}

export interface Order {
  id: string;
  number: number;
  orgId: string;
  title: string;
  contentType: ContentTypeId;
  status: OrderStatus;
  wordCount: number;
  quantity: number;
  turnaround: Turnaround;
  tier: QualityTier;
  addOns: AddOnId[];
  priority: Priority;
  keywords: string[];
  tone: string;
  audience: string;
  brief: string;
  brandProfileId?: string;
  writerId?: string;
  editorId?: string;
  priceCents: number;
  createdAt: string;
  dueAt: string;
  deliveredAt?: string;
  progress: number; // 0–100
}

export interface OrderEvent {
  id: string;
  orderId: string;
  type: "created" | "status" | "comment" | "delivery" | "revision" | "assigned";
  actor: string;
  message: string;
  at: string;
}

export interface Comment {
  id: string;
  orderId: string;
  author: Person;
  isStaff: boolean;
  body: string;
  at: string;
}

export interface Deliverable {
  id: string;
  orderId: string;
  version: number;
  title: string;
  wordCount: number;
  excerpt: string;
  deliveredAt: string;
  format: "docx" | "md" | "gdoc";
  /** Full Markdown body of the delivered piece. */
  body: string;
  note?: string;
}

export interface RevisionRequest {
  id: string;
  orderId: string;
  deliverableId?: string;
  notes: string;
  status: "open" | "resolved";
  createdAt: string;
}

export interface NotificationPrefs {
  [event: string]: { email: boolean; inApp: boolean };
}

export interface ProfileSettings {
  phone: string;
  timezone: string;
}

export interface WorkspaceSettings {
  website: string;
  industry: string;
  address: string;
  instructions: string;
}

export interface BillingSettings {
  lowBalanceAlerts: boolean;
  autoTopUp: boolean;
  invoiceAttachments: boolean;
  monthlyBudgetCents: number;
}

export type ClientSettingKey = "reminders" | "lateFees" | "currency" | "attachments" | "customRate" | "discount";

export interface AdminSettings {
  autoAssign: boolean;
  overdueAlerts: boolean;
  staff2fa: boolean;
}

export interface SupportMessage {
  id: string;
  subject: string;
  body: string;
  at: string;
}

export interface BrandProfile {
  id: string;
  name: string;
  voice: string;
  tone: string[];
  audience: string;
  dos: string[];
  donts: string[];
  references: string[];
  isDefault: boolean;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  orgId: string;
  amountCents: number;
  status: "paid" | "open" | "overdue" | "void";
  issuedAt: string;
  dueAt: string;
  orderIds: string[];
}

export interface TeamMember extends Person {
  role: Role;
  status: "active" | "invited";
  lastActive?: string;
}

export interface StaffMember extends Person {
  role: StaffRole;
  specialties: ContentTypeId[];
  activeOrders: number;
  capacityWords: number; // per week
  rating: number;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href: string;
  kind: "delivery" | "comment" | "status" | "billing";
  /** Who sees it. Defaults to "client". */
  audience?: "client" | "staff";
}
