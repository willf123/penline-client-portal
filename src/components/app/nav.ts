import {
  CalendarDays,
  CreditCard,
  FileText,
  Inbox,
  LayoutGrid,
  Library,
  LifeBuoy,
  Palette,
  PenLine,
  Receipt,
  Settings,
  SquarePlus,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Match exactly instead of prefix. */
  exact?: boolean;
}

export const clientNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/orders", label: "Orders", icon: FileText },
  { href: "/orders/new", label: "New order", icon: SquarePlus, exact: true },
  { href: "/content", label: "Content library", icon: Library },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/brand", label: "Brand voice", icon: Palette },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/team", label: "Team", icon: Users },
];

export const clientNavBottom: NavItem[] = [
  { href: "/help", label: "Help & support", icon: LifeBuoy },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/admin/orders", label: "Order queue", icon: Inbox },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/writers", label: "Writers", icon: PenLine },
  { href: "/admin/invoices", label: "Invoices", icon: Receipt },
  { href: "/admin/pricing", label: "Pricing", icon: Tag },
];

export const adminNavBottom: NavItem[] = [{ href: "/admin/settings", label: "Settings", icon: Settings }];

export function isActive(pathname: string, item: NavItem, all: NavItem[]) {
  if (item.exact) return pathname === item.href;
  if (pathname === item.href) return true;
  if (!pathname.startsWith(item.href + "/")) return false;
  // Don't highlight "/orders" when a more specific exact item ("/orders/new") matches.
  return !all.some((o) => o !== item && o.href.length > item.href.length && (o.exact ? pathname === o.href : pathname.startsWith(o.href)));
}
