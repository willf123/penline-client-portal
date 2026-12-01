import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Download, Plus } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page";
import { OrdersView } from "@/components/app/orders-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { listOrders } from "@/lib/data";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Orders" };

async function OrdersPage() {
  const orders = await listOrders();
  return (
    <PageContainer>
      <PageHeader
        title="Orders"
        crumbs={[{ label: "Orders" }]}
        actions={
          <>
            <Button asChild>
            <a href="/api/orders/export" download>
              <Download /> Export CSV
            </a>
          </Button>
            <Button asChild variant="primary">
              <Link href="/orders/new">
                <Plus /> New order
              </Link>
            </Button>
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <OrdersView orders={orders} basePath="/orders" />
      </Suspense>
    </PageContainer>
  );
}

export default streamed(OrdersPage);
