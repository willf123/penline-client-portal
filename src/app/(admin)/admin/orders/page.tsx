import { Suspense } from "react";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page";
import { OrdersView } from "@/components/app/orders-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { listAllOrders, listOrganizations, listStaff } from "@/lib/data";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Order queue" };

async function AdminOrdersPage() {
  const [orders, orgs, staff] = await Promise.all([listAllOrders(), listOrganizations(), listStaff()]);
  return (
    <PageContainer>
      <PageHeader
        title="Order queue"
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Orders" }]}
        actions={
          <Button asChild>
            <a href="/api/orders/export?scope=admin" download>
              <Download /> Export CSV
            </a>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <OrdersView
          orders={orders}
          basePath="/admin/orders"
          draggable
          orgs={Object.fromEntries(orgs.map((o) => [o.id, { name: o.name, logoColor: o.logoColor }]))}
          people={Object.fromEntries(staff.map((s) => [s.id, { name: s.name, avatarColor: s.avatarColor }]))}
        />
      </Suspense>
    </PageContainer>
  );
}

export default streamed(AdminOrdersPage);
