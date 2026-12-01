import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Building2, CalendarClock, Gauge, Hash, Mail, Target, Timer } from "lucide-react";
import { PageContainer, PageHeader, SettingRow } from "@/components/app/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, OrgLogo } from "@/components/ui/misc";
import { OrderStepper, StatusBadge, longDate } from "@/components/app/order-bits";
import { CommentThread, DeliverableActions } from "@/components/app/order-interactions";
import { AdminOrderControls } from "@/components/admin/admin-order-controls";
import { getOrder, listStaff } from "@/lib/data";
import { TIERS, TURNAROUNDS, contentType } from "@/lib/catalog";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export async function generateMetadata(props: PageProps<"/admin/orders/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const data = await getOrder(id);
  return { title: data ? `Manage · ${data.order.title}` : "Order not found" };
}

async function AdminOrderPage(props: PageProps<"/admin/orders/[id]">) {
  const { id } = await props.params;
  const [data, staff] = await Promise.all([getOrder(id), listStaff()]);
  if (!data) notFound();
  const { order, org, comments, events, deliverables, revisions } = data;
  const type = contentType(order.contentType);
  const me = staff[0];

  return (
    <PageContainer>
      <PageHeader title={`Order #${order.number}`} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Orders", href: "/admin/orders" }, { label: order.title }]} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardBody>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={order.status} />
                {order.priority === "high" && <Badge tone="danger">High priority</Badge>}
              </div>
              <h2 className="mt-3 text-lg font-semibold tracking-tight">{order.title}</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">
                {type.label} · {formatNumber(order.wordCount * order.quantity)} words · {formatCurrency(order.priceCents)}
              </p>
              <div className="mt-6">
                <OrderStepper status={order.status} />
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Client brief" />
            <CardBody className="flex flex-col gap-4">
              <p className="whitespace-pre-line text-[13px] leading-relaxed">{order.brief}</p>
              <div className="flex flex-wrap gap-1.5">
                {order.keywords.map((k) => (
                  <Badge key={k}>{k}</Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Tone: <span className="font-medium text-foreground">{order.tone}</span> · Audience: <span className="font-medium text-foreground">{order.audience}</span>
              </p>
            </CardBody>
          </Card>
          {revisions.some((r) => r.status === "open") && (
            <Card className="border-warning/30">
              <CardHeader title="Open revision request" />
              <ul className="flex flex-col gap-2 p-5">
                {revisions
                  .filter((r) => r.status === "open")
                  .map((r) => (
                    <li key={r.id} className="whitespace-pre-line rounded-lg bg-warning-soft px-4 py-3 text-[13px]">
                      {r.notes}
                    </li>
                  ))}
              </ul>
            </Card>
          )}
          {deliverables.length > 0 && (
            <Card>
              <CardHeader title="Delivered versions" />
              <ul className="flex flex-col gap-3 p-5">
                {deliverables.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">
                        v{d.version} · {d.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatNumber(d.wordCount)} words · {longDate(d.deliveredAt)}
                      </p>
                    </div>
                    <DeliverableActions id={d.id} title={d.title} body={d.body} admin />
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <CardHeader title="Client conversation" description="Messages are visible to the client." />
            <CommentThread orderId={order.id} comments={comments} me={me} as="staff" />
          </Card>
        </div>
        <aside className="flex flex-col gap-6">
          <AdminOrderControls orderId={order.id} orderTitle={order.title} status={order.status} writerId={order.writerId} editorId={order.editorId} staff={staff} />
          <Card className="p-5">
            <h2 className="mb-4 text-[15px] font-semibold">Client</h2>
            <Link href={`/admin/clients/${org.id}`} className="flex items-center gap-3 rounded-lg border border-border p-3.5 transition hover:border-border-strong">
              <OrgLogo name={org.name} color={org.logoColor} size={36} />
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold">{org.name}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Mail className="size-3" /> {org.contact.email}
                </span>
              </span>
            </Link>
            <div className="mt-3 flex flex-col gap-3">
              <SettingRow icon={<Building2 />} title="Plan" description={org.industry} value={<span className="capitalize">{org.plan}</span>} />
              <SettingRow icon={<Hash />} title="Content type" value={type.label} />
              <SettingRow icon={<Target />} title="Words" value={formatNumber(order.wordCount * order.quantity)} />
              <SettingRow icon={<Timer />} title="Turnaround" value={TURNAROUNDS[order.turnaround].label} />
              <SettingRow icon={<Gauge />} title="Tier" value={TIERS[order.tier].label} />
              <SettingRow icon={<CalendarClock />} title="Due" value={longDate(order.dueAt)} />
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="mb-4 text-[15px] font-semibold">Audit log</h3>
            <ol className="relative ml-1 flex flex-col gap-4 border-l border-border pl-5">
              {events.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[25px] top-1 size-2.5 rounded-full border-2 border-card bg-foreground ring-1 ring-border" />
                  <p className="text-[13px] font-medium">{e.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.actor} · {longDate(e.at)}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
}

export default streamed(AdminOrderPage);
