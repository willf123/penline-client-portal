import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { AppShellSkeleton } from "@/components/app/skeletons";
import { listAllOrders, listNotifications, listStaff } from "@/lib/data";
import { site } from "@/lib/site";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const [staff, orders, notifications] = await Promise.all([listStaff(), listAllOrders(), listNotifications("staff")]);
  // Mock mode: act as the first staff admin. Phase 3 resolves this from the auth session.
  const me = staff[0];
  return (
    <AppShell
      variant="admin"
      user={{ name: me.name, email: me.email, avatarColor: me.avatarColor, orgName: `${site.name} · Staff`, isStaff: true }}
      orders={orders.map((o) => ({ id: o.id, number: o.number, title: o.title }))}
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
