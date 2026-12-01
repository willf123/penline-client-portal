"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { Menu as MenuIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo";
import { adminNav, adminNavBottom, clientNav, clientNavBottom, isActive, type NavItem } from "./nav";
import { SheetContent, Tooltip, TooltipProvider } from "@/components/ui/overlay";
import { CommandPalette, type PaletteOrder } from "./command-palette";
import { ShellContext, type ShellUser } from "./shell-context";
import type { Notification } from "@/lib/types";

export function AppShell({
  variant,
  user,
  orders,
  notifications,
  children,
}: {
  variant: "client" | "admin";
  user: ShellUser;
  orders: PaletteOrder[];
  notifications: Notification[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const top = variant === "admin" ? adminNav : clientNav;
  const bottom = variant === "admin" ? adminNavBottom : clientNavBottom;
  const all = [...top, ...bottom];
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const ctx = { variant, user, notifications, openPalette: () => setPaletteOpen(true) };

  return (
    <ShellContext.Provider value={ctx}>
      <TooltipProvider delayDuration={150}>
        <div className="flex min-h-dvh bg-canvas">
          <a
            href="#main"
            className="sr-only z-[60] rounded-md bg-foreground px-3 py-2 text-sm text-background focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
          >
            Skip to content
          </a>

          {/* Desktop icon rail */}
          <aside className="sticky top-0 hidden h-dvh w-[68px] shrink-0 flex-col items-center bg-rail py-5 text-rail-foreground md:flex dark:border-r dark:border-border">
            <Link
              href={variant === "admin" ? "/admin" : "/dashboard"}
              aria-label="Home"
              className="mb-8 text-white transition-transform hover:scale-105"
            >
              <LogoMark size={30} />
            </Link>
            <nav aria-label="Primary" className="flex flex-1 flex-col items-center gap-2">
              {top.map((item) => (
                <RailLink key={item.href} item={item} active={isActive(pathname, item, all)} />
              ))}
            </nav>
            <nav aria-label="Secondary" className="flex flex-col items-center gap-2">
              {bottom.map((item) => (
                <RailLink key={item.href} item={item} active={isActive(pathname, item, all)} />
              ))}
            </nav>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            {/* Mobile top bar */}
            <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-rail px-4 text-white md:hidden">
              <Link href={variant === "admin" ? "/admin" : "/dashboard"} aria-label="Home">
                <LogoMark size={26} />
              </Link>
              <D.Root open={mobileOpen} onOpenChange={setMobileOpen}>
                <D.Trigger aria-label="Open navigation" className="rounded-md p-2 hover:bg-white/10">
                  <MenuIcon className="size-5" />
                </D.Trigger>
                <SheetContent side="left" title="Navigation" className="bg-rail text-rail-foreground">
                  <div className="flex h-14 items-center justify-between px-4">
                    <LogoMark size={26} className="text-white" />
                    <D.Close aria-label="Close navigation" className="rounded-md p-2 text-white hover:bg-white/10">
                      <X className="size-5" />
                    </D.Close>
                  </div>
                  <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2">
                    {all.map((item) => {
                      const active = isActive(pathname, item, all);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition",
                            active ? "bg-rail-active text-white" : "hover:bg-white/5 hover:text-white",
                          )}
                        >
                          <item.icon className="size-[18px]" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </nav>
                </SheetContent>
              </D.Root>
            </header>

            <main id="main" className="flex-1">
              {children}
            </main>
          </div>
        </div>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} variant={variant} orders={orders} />
      </TooltipProvider>
    </ShellContext.Provider>
  );
}

function RailLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Tooltip content={item.label} side="right">
      <Link
        href={item.href}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex size-10 items-center justify-center rounded-lg transition-colors duration-150",
          active ? "bg-rail-active text-rail-active-foreground" : "hover:bg-white/[0.06] hover:text-white",
        )}
      >
        <Icon className="size-[19px]" strokeWidth={1.75} />
      </Link>
    </Tooltip>
  );
}
