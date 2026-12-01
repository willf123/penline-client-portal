"use client";

import * as React from "react";
import type { Notification } from "@/lib/types";

export interface ShellUser {
  name: string;
  email: string;
  avatarColor: string;
  orgName: string;
  isStaff: boolean;
}

export interface ShellContextValue {
  variant: "client" | "admin";
  user: ShellUser;
  notifications: Notification[];
  openPalette: () => void;
}

export const ShellContext = React.createContext<ShellContextValue | null>(null);

export function useShell() {
  const ctx = React.useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used inside <AppShell>");
  return ctx;
}
