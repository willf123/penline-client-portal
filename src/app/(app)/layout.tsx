import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { AppShellSkeleton } from "@/components/app/skeletons";
import { getSession, listNotifications, listOrders } from "@/lib/data";

export default function ClientAppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <ClientShell>{children}</ClientShell>
    </Suspense>
  );
}

async function ClientShell({ children }: { children: React.ReactNode }) {
  const [{ user, org, isStaff }, orders, notifications] = await Promise.all([getSession(), listOrders(), listNotifications()]);
  return (
    <AppShell
      variant="client"
      user={{ name: user.name, email: user.email, avatarColor: user.avatarColor, orgName: org.name, isStaff }}
      orders={orders.map((o) => ({ id: o.id, number: o.number, title: o.title }))}
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
