import * as React from "react";
import { cn, initials } from "@/lib/utils";
import type { StatusTone } from "@/lib/catalog";

const toneClass: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground ring-border",
  info: "bg-info-soft text-info ring-info/15",
  violet: "bg-violet-soft text-violet ring-violet/15",
  warning: "bg-warning-soft text-warning ring-warning/20",
  success: "bg-success-soft text-success ring-success/15",
  primary: "bg-primary-soft text-primary ring-primary/15",
  danger: "bg-danger-soft text-danger ring-danger/15",
};

export function Badge({
  tone = "neutral",
  dot,
  className,
  children,
}: {
  tone?: StatusTone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[11px] font-medium ring-1 ring-inset",
        toneClass[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** Palette colours are bright; 20% black keeps white initials at WCAG AA contrast (≥ 4.5:1). */
const legibleFill = (color: string) => `color-mix(in srgb, ${color} 80%, black)`;

export function Avatar({
  name,
  color = "#0a0a0a",
  size = 32,
  className,
}: {
  name: string;
  color?: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, background: legibleFill(color), fontSize: Math.max(10, size * 0.36) }}
    >
      {initials(name)}
    </span>
  );
}

export function OrgLogo({ name, color, size = 24 }: { name: string; color: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: legibleFill(color), fontSize: size * 0.45 }}
    >
      {name[0]}
    </span>
  );
}

export function Progress({
  value,
  className,
  tone = "primary",
  label = "Progress",
}: {
  value: number;
  className?: string;
  tone?: "primary" | "dark" | "success";
  /** Accessible name, e.g. "Order progress" (screen readers announce it with the value). */
  label?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          tone === "primary" && "bg-primary",
          tone === "dark" && "bg-foreground",
          tone === "success" && "bg-success",
        )}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Separator({ className, vertical }: { className?: string; vertical?: boolean }) {
  return <div role="separator" className={cn("shrink-0 bg-border", vertical ? "w-px self-stretch" : "h-px w-full", className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} />;
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted px-1 font-sans text-[10px] font-medium text-muted-foreground",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

/** The small bordered icon tile used in the reference "Client Settings" rows. */
export function IconTile({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground shadow-card [&_svg]:size-4",
        className,
      )}
    >
      {children}
    </span>
  );
}
