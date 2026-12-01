"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Dialog as D } from "radix-ui";
import { FileText, Moon, Search, Sun, Monitor } from "lucide-react";
import { useTheme } from "next-themes";
import { adminNav, adminNavBottom, clientNav, clientNavBottom } from "./nav";
import { Kbd } from "@/components/ui/misc";

export interface PaletteOrder {
  id: string;
  number: number;
  title: string;
}

export function CommandPalette({
  open,
  onOpenChange,
  variant,
  orders,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  variant: "client" | "admin";
  orders: PaletteOrder[];
}) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const nav = variant === "admin" ? [...adminNav, ...adminNavBottom] : [...clientNav, ...clientNavBottom];
  const orderBase = variant === "admin" ? "/admin/orders" : "/orders";

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  const itemClass =
    "flex cursor-pointer select-none items-center gap-3 rounded-md px-3 py-2 text-[13px] text-foreground data-[selected=true]:bg-accent [&_svg]:size-4 [&_svg]:text-muted-foreground";

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <D.Content className="fixed left-1/2 top-[14vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-popover shadow-pop data-[state=open]:animate-scale-in focus:outline-none">
          <D.Title className="sr-only">Command palette</D.Title>
          <D.Description className="sr-only">Search pages, orders and actions</D.Description>
          <Command loop className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="size-4 text-muted-foreground" />
              <Command.Input
                autoFocus
                placeholder="Search pages, orders, actions…"
                className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle-foreground"
              />
              <Kbd>Esc</Kbd>
            </div>
            <Command.List className="max-h-[50vh] overflow-y-auto p-2 scrollbar-thin">
              <Command.Empty className="px-3 py-8 text-center text-sm text-muted-foreground">No results.</Command.Empty>
              <Command.Group heading="Navigate" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-subtle-foreground">
                {nav.map((n) => (
                  <Command.Item key={n.href} value={n.label} onSelect={() => run(() => router.push(n.href))} className={itemClass}>
                    <n.icon />
                    {n.label}
                  </Command.Item>
                ))}
              </Command.Group>
              {orders.length > 0 && (
                <Command.Group heading="Orders" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-subtle-foreground">
                  {orders.slice(0, 40).map((o) => (
                    <Command.Item
                      key={o.id}
                      value={`#${o.number} ${o.title}`}
                      onSelect={() => run(() => router.push(`${orderBase}/${o.id}`))}
                      className={itemClass}
                    >
                      <FileText />
                      <span className="truncate">{o.title}</span>
                      <span className="ml-auto text-xs text-subtle-foreground">#{o.number}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              <Command.Group heading="Theme" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-subtle-foreground">
                <Command.Item value="Light theme" onSelect={() => run(() => setTheme("light"))} className={itemClass}>
                  <Sun /> Light theme
                </Command.Item>
                <Command.Item value="Dark theme" onSelect={() => run(() => setTheme("dark"))} className={itemClass}>
                  <Moon /> Dark theme
                </Command.Item>
                <Command.Item value="System theme" onSelect={() => run(() => setTheme("system"))} className={itemClass}>
                  <Monitor /> System theme
                </Command.Item>
              </Command.Group>
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
