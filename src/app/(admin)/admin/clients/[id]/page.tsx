import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page";
import { ClientSettingsPanel } from "@/components/admin/admin-forms";
import { Card } from "@/components/ui/card";
import { Badge, OrgLogo, Skeleton } from "@/components/ui/misc";
import { OrdersView } from "@/components/app/orders-view";
import { getOrganization, listOrders, listStaff } from "@/lib/data";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export async function generateMetadata(props: PageProps<"/admin/clients/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const org = await getOrganization(id);
  return { title: org?.name ?? "Client not found" };
}

async function ClientDetailPage(props: PageProps<"/admin/clients/[id]">) {
  const { id } = await props.params;
  const [org, orders, staff] = await Promise.all([getOrganization(id), listOrders(id), listStaff()]);
  if (!org) notFound();
  const spend = orders.reduce((s, o) => s + o.priceCents, 0);
  const words = orders.reduce((s, o) => s + o.wordCount * o.quantity, 0);

  return (
    <PageContainer>
      <PageHeader title="Clients" crumbs={[{ label: "Clients", href: "/admin/clients" }, { label: org.name }]} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-4">
              <OrgLogo name={org.name} color={org.logoColor} size={52} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-semibold tracking-tight">{org.name}</h2>
                  <Badge className="capitalize">{org.plan}</Badge>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted-foreground">
                  <Mail className="size-3.5" /> {org.contact.name} · {org.contact.email}
                </p>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                ["Orders", formatNumber(orders.length)],
                ["Words", formatNumber(words)],
                ["Lifetime spend", formatCurrency(spend, { whole: true })],
                ["Balance", formatCurrency(org.balanceCents, { whole: true })],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-border p-3.5">
                  <dt className="text-xs text-muted-foreground">{k}</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Suspense fallback={<Skeleton className="h-96" />}>
            <OrdersView
              orders={orders}
              basePath="/admin/orders"
              people={Object.fromEntries(staff.map((s) => [s.id, { name: s.name, avatarColor: s.avatarColor }]))}
            />
          </Suspense>
        </div>
        <aside>
          <Card className="p-5">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">Client Settings</h2>
            <ClientSettingsPanel orgId={org.id} settings={org.settings} />
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
}

export default streamed(ClientDetailPage);
