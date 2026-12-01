"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Bell, CheckCheck, CreditCard, FileCheck2, LogOut, MessageSquare, Monitor, Moon, RefreshCw, Search, Settings, Shield, Sun, User } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { useShell } from "./shell-context";
import { useLiveNotifications } from "./use-live-notifications";
import { Avatar, Kbd } from "@/components/ui/misc";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Popover, PopoverContent, PopoverTrigger } from "@/components/ui/overlay";
import { cn, initials } from "@/lib/utils";
import type { Notification } from "@/lib/types";
import { markNotificationsReadAction } from "@/lib/actions/client";
import { markStaffNotificationsReadAction } from "@/lib/actions/admin";
import { signOutAction } from "@/lib/actions/auth";

const kindIcon: Record<Notification["kind"], React.ElementType> = {
  delivery: FileCheck2,
  comment: MessageSquare,
  status: RefreshCw,
  billing: CreditCard,
};

export function HeaderUtilities() {
  const { openPalette } = useShell();
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={openPalette}
        className="hidden h-9 w-56 items-center gap-2 rounded-md border border-border bg-card px-3 text-[13px] text-subtle-foreground shadow-card transition hover:border-border-strong lg:flex"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Search…</span>
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
      </button>
      <button
        type="button"
        onClick={openPalette}
        aria-label="Search"
        className="inline-flex size-9 items-center justify-center rounded-md border border-border bg-card shadow-card transition hover:bg-accent lg:hidden"
      >
        <Search className="size-4" />
      </button>
      <NotificationsButton />
      <UserMenu />
    </div>
  );
}

function NotificationsButton() {
  const { notifications, variant } = useShell();
  useLiveNotifications(variant === "admin" ? "staff" : "client");
  const [items, markOptimistic] = React.useOptimistic(notifications, (state, ids: string[] | "all") =>
    state.map((n) => (ids === "all" || ids.includes(n.id) ? { ...n, read: true } : n)),
  );
  const [, startTransition] = React.useTransition();
  const markRead = (ids: string[] | "all") =>
    startTransition(async () => {
      markOptimistic(ids);
      await (variant === "admin" ? markStaffNotificationsReadAction : markNotificationsReadAction)(ids);
    });
  const unread = items.filter((n) => !n.read).length;

  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        className="relative inline-flex size-9 items-center justify-center rounded-md border border-border bg-card shadow-card transition hover:bg-accent"
      >
        <Bell className="size-4" />
        {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-card" />}
      </PopoverTrigger>
      <PopoverContent className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <button
            type="button"
            onClick={() => markRead("all")}
            disabled={unread === 0}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
          >
            <CheckCheck className="size-3.5" /> Mark all read
          </button>
        </div>
        <ul className="max-h-96 overflow-y-auto p-1.5 scrollbar-thin">
          {items.length === 0 && <li className="px-3 py-8 text-center text-[13px] text-muted-foreground">You&apos;re all caught up.</li>}
          {items.map((n) => {
            const Icon = kindIcon[n.kind];
            return (
              <li key={n.id}>
                <Link href={n.href} onClick={() => !n.read && markRead([n.id])} className="flex gap-3 rounded-lg p-2.5 transition hover:bg-accent">
                  <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card">
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className={cn("truncate text-[13px]", n.read ? "font-medium" : "font-semibold")}>{n.title}</span>
                      {!n.read && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>
                    <span className="mt-1 block text-[11px] text-subtle-foreground" suppressHydrationWarning>
                      {formatDistanceToNowStrict(new Date(n.at), { addSuffix: true })}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="border-t border-border p-2">
          <Link href={variant === "admin" ? "/admin/settings" : "/settings/notifications"} className="block rounded-md px-2 py-1.5 text-center text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
            Notification settings
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function UserMenu() {
  const { user, variant } = useShell();
  const { theme, setTheme } = useTheme();
  return (
    <Menu>
      <MenuTrigger aria-label={`Account menu, ${initials(user.name)}`} className="rounded-full transition hover:opacity-90 focus-visible:outline-offset-2">
        <Avatar name={user.name} color={user.avatarColor} size={36} />
      </MenuTrigger>
      <MenuContent className="w-60">
        <div className="px-2.5 py-2">
          <p className="truncate text-[13px] font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
        <MenuSeparator />
        <MenuLabel>{user.orgName}</MenuLabel>
        <MenuItem asChild>
          <Link href="/settings/profile">
            <User /> Profile
          </Link>
        </MenuItem>
        <MenuItem asChild>
          <Link href={variant === "admin" ? "/admin/settings" : "/settings"}>
            <Settings /> Settings
          </Link>
        </MenuItem>
        {user.isStaff && (
          <MenuItem asChild>
            <Link href={variant === "admin" ? "/dashboard" : "/admin"}>
              <Shield /> {variant === "admin" ? "Switch to client view" : "Switch to admin"}
            </Link>
          </MenuItem>
        )}
        <MenuSeparator />
        <MenuLabel>Theme</MenuLabel>
        <div className="grid grid-cols-3 gap-1 px-1 pb-1">
          {(
            [
              ["light", Sun],
              ["dark", Moon],
              ["system", Monitor],
            ] as const
          ).map(([t, Icon]) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              aria-pressed={theme === t}
              aria-label={`${t} theme`}
              className={cn(
                "flex h-8 items-center justify-center rounded-md border border-transparent text-muted-foreground transition hover:bg-accent",
                theme === t && "border-border bg-accent text-foreground",
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
        <MenuSeparator />
        <MenuItem onSelect={() => void signOutAction()}>
          <LogOut /> Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
