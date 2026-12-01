"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Building2, ChevronRight, Palette, ShieldCheck, User } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/settings/profile", label: "Profile", desc: "Name, email, photo", icon: User },
  { href: "/settings/workspace", label: "Workspace", desc: "Company details & defaults", icon: Building2 },
  { href: "/settings/notifications", label: "Notifications", desc: "Email & in-app alerts", icon: Bell },
  { href: "/settings/appearance", label: "Appearance", desc: "Theme & density", icon: Palette },
  { href: "/settings/security", label: "Security", desc: "Password, 2FA, sessions", icon: ShieldCheck },
];

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="flex flex-col gap-2.5">
      {items.map((i) => {
        const active = pathname === i.href;
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3.5 rounded-lg border bg-card px-4 py-3 shadow-card transition",
              active ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-border-strong",
            )}
          >
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card shadow-card">
              <i.icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold">{i.label}</span>
              <span className="block truncate text-xs text-muted-foreground">{i.desc}</span>
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        );
      })}
    </nav>
  );
}
