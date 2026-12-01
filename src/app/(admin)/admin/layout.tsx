import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { AppShellSkeleton } from "@/components/app/skeletons";
import { getAuth, listAllOrders, listNotifications } from "@/lib/data";
import { site } from "@/lib/site";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const auth = await getAuth();
  if (!auth) redirect("/sign-in?next=/admin");
  // Staff only. Non-staff never see admin UI (and RLS limits their data to their own org regardless).
  if (!auth.isStaff || !auth.staff) redirect("/dashboard");
  const [orders, notifications] = await Promise.all([listAllOrders(), listNotifications("staff")]);
  return (
    <AppShell
      variant="admin"
      user={{ name: auth.staff.name, email: auth.email, avatarColor: auth.staff.avatarColor, orgName: `${site.name} · Staff`, isStaff: true }}
      orders={orders.map((o) => ({ id: o.id, number: o.number, title: o.title }))}
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
