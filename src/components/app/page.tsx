import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { HeaderUtilities } from "./header-utilities";

export interface Crumb {
  label: string;
  href?: string;
}

/** Page frame: big title + utilities row, then breadcrumb + actions — mirrors the reference layout. */
export function PageHeader({
  title,
  crumbs,
  actions,
  description,
}: {
  title: React.ReactNode;
  crumbs?: Crumb[];
  actions?: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header className="mb-7">
      <div className="flex items-center justify-between gap-4">
        <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
        <HeaderUtilities />
      </div>
      {(crumbs || actions || description) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            {crumbs && (
              <nav aria-label="Breadcrumb">
                <ol className="flex flex-wrap items-center gap-1 text-[13px]">
                  {crumbs.map((c, i) => {
                    const last = i === crumbs.length - 1;
                    return (
                      <li key={i} className="flex items-center gap-1">
                        {c.href && !last ? (
                          <Link href={c.href} className="text-muted-foreground transition hover:text-foreground">
                            {c.label}
                          </Link>
                        ) : (
                          <span className={cn(last ? "font-medium text-foreground" : "text-muted-foreground")} aria-current={last ? "page" : undefined}>
                            {c.label}
                          </span>
                        )}
                        {!last && <span className="text-muted-foreground">/</span>}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            )}
            {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
    </header>
  );
}

export function PageContainer({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 md:px-8 md:py-8", className)}>{children}</div>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <span className="mb-4 inline-flex size-11 items-center justify-center rounded-lg border border-border bg-card shadow-card [&_svg]:size-5">{icon}</span>
      <p className="text-sm font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Row in the style of the reference "Client Settings" panel. */
export function SettingRow({
  icon,
  title,
  description,
  value,
  href,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  value?: React.ReactNode;
  href?: string;
  children?: React.ReactNode;
}) {
  const inner = (
    <>
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card shadow-card [&_svg]:size-4">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold">{title}</span>
        {description && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{description}</span>}
      </span>
      {value !== undefined && <span className="text-[13px] font-semibold">{value}</span>}
      {children}
    </>
  );
  const cls = "flex w-full items-center gap-3.5 rounded-lg border border-border bg-card px-4 py-3.5 text-left shadow-card transition";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-border-strong hover:bg-accent/40")}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
