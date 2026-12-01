import * as React from "react";
import {
  BookOpenText,
  FileSearch,
  Mail,
  MessagesSquare,
  Newspaper,
  PanelsTopLeft,
  ShoppingBag,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { format } from "date-fns";
import { STATUSES, LIFECYCLE_STEPS } from "@/lib/catalog";
import type { ContentTypeId, OrderStatus } from "@/lib/types";
import { Badge } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export const CONTENT_ICONS: Record<ContentTypeId, LucideIcon> = {
  blog_post: Newspaper,
  seo_article: FileSearch,
  landing_page: PanelsTopLeft,
  email_sequence: Mail,
  product_descriptions: ShoppingBag,
  social_posts: MessagesSquare,
  whitepaper: BookOpenText,
  case_study: Trophy,
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const s = STATUSES[status];
  return (
    <Badge tone={s.tone} dot>
      {s.label}
    </Badge>
  );
}

export function ContentTypeIcon({ type, className }: { type: ContentTypeId; className?: string }) {
  const Icon = CONTENT_ICONS[type];
  return (
    <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card shadow-card", className)}>
      <Icon className="size-4" />
    </span>
  );
}

export function shortDate(iso: string) {
  return format(new Date(iso), "MMM d");
}
export function longDate(iso: string) {
  return format(new Date(iso), "MMM d, yyyy");
}

/** Lifecycle stepper used on order detail. */
export function OrderStepper({ status }: { status: OrderStatus }) {
  const current = STATUSES[status].step;
  const halted = status === "cancelled" || status === "on_hold";
  return (
    <ol className="grid grid-cols-5 gap-2" aria-label="Order progress">
      {LIFECYCLE_STEPS.map((label, i) => {
        const stepNo = i + 1;
        const done = !halted && (current > stepNo || status === "completed");
        const active = !halted && !done && current === stepNo;
        return (
          <li key={label} className="flex flex-col gap-2">
            <span
              className={cn(
                "h-1.5 rounded-full",
                done ? "bg-foreground" : active ? "bg-primary" : "bg-muted",
              )}
            />
            <span className={cn("text-xs", done || active ? "font-medium text-foreground" : "text-subtle-foreground")}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
