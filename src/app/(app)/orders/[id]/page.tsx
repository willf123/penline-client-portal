import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  CalendarClock,
  FileText,
  Gauge,
  Hash,
  MessageSquareWarning,
  Palette,
  PenLine,
  Sparkles,
  Target,
  Timer,
  Users,
} from "lucide-react";
import { PageContainer, PageHeader, SettingRow } from "@/components/app/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, Badge } from "@/components/ui/misc";
import { OrderStepper, StatusBadge, longDate } from "@/components/app/order-bits";
import { CommentThread, DeliverableActions, OrderMenu, ReviewActions } from "@/components/app/order-interactions";
import { getClientOrder, getSession } from "@/lib/data";
import { ADD_ONS, TIERS, TURNAROUNDS, contentType } from "@/lib/catalog";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export async function generateMetadata(props: PageProps<"/orders/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const data = await getClientOrder(id);
  return { title: data ? data.order.title : "Order not found" };
}

async function OrderDetailPage(props: PageProps<"/orders/[id]">) {
  const { id } = await props.params;
  const [data, { user }] = await Promise.all([getClientOrder(id), getSession()]);
  if (!data) notFound();
  const { order, events, comments, deliverables, revisions, writer, editor, brandProfile } = data;
  const type = contentType(order.contentType);

  return (
    <PageContainer>
      <PageHeader
        title={`Order #${order.number}`}
        crumbs={[{ label: "Orders", href: "/orders" }, { label: order.title }]}
        actions={
          <OrderMenu orderId={order.id} status={order.status} />
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardBody>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={order.status} />
                    {order.priority === "high" && <Badge tone="danger">High priority</Badge>}
                  </div>
                  <h2 className="mt-3 text-lg font-semibold tracking-tight">{order.title}</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {type.label} · {formatNumber(order.wordCount)} words{order.quantity > 1 ? ` × ${order.quantity}` : ""} · Placed {longDate(order.createdAt)}
                  </p>
                </div>
                {order.status === "delivered" && <ReviewActions orderId={order.id} orderTitle={order.title} />}
              </div>
              <div className="mt-6">
                <OrderStepper status={order.status} />
              </div>
            </CardBody>
          </Card>

          {deliverables.length > 0 && (
            <Card>
              <CardHeader title="Deliverables" description="Preview, copy or download each version." />
              <ul className="flex flex-col gap-3 p-5">
                {deliverables.map((d) => (
                  <li key={d.id} className="rounded-lg border border-border p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary">
                        <FileText className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold">{d.title}</p>
                        <p className="text-xs text-muted-foreground">
                          Version {d.version} · {formatNumber(d.wordCount)} words · Delivered {longDate(d.deliveredAt)}
                        </p>
                      </div>
                      <DeliverableActions id={d.id} title={d.title} body={d.body} />
                    </div>
                    <blockquote className="mt-4 border-l-2 border-border pl-4 text-[13px] leading-relaxed text-muted-foreground">{d.excerpt}</blockquote>
                    {d.note && <p className="mt-3 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground"><span className="font-medium text-foreground">Note from the team:</span> {d.note}</p>}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {revisions.some((r) => r.status === "open") && (
            <Card className="border-warning/30">
              <CardHeader title="Revision in progress" description="Your writer is working on these changes." />
              <ul className="flex flex-col gap-2 p-5">
                {revisions.filter((r) => r.status === "open").map((r) => (
                  <li key={r.id} className="flex gap-3 rounded-lg bg-warning-soft px-4 py-3 text-[13px]">
                    <MessageSquareWarning className="mt-0.5 size-4 shrink-0 text-warning" />
                    <span className="whitespace-pre-line">{r.notes}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <CardHeader title="Brief" />
            <CardBody className="flex flex-col gap-5">
              <p className="whitespace-pre-line text-[13px] leading-relaxed text-foreground/85">{order.brief}</p>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Target keywords</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {order.keywords.length ? order.keywords.map((k) => <Badge key={k}>{k}</Badge>) : <span className="text-[13px]">—</span>}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tone</dt>
                  <dd className="mt-1.5 text-[13px] font-medium">{order.tone}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Audience</dt>
                  <dd className="mt-1.5 text-[13px] font-medium">{order.audience || "—"}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Messages" description="Chat directly with your writer and editor." />
            <CommentThread orderId={order.id} comments={comments} me={user} />
          </Card>
        </div>

        <aside className="flex flex-col gap-6">
          <Card className="p-5">
            <h2 className="mb-4 text-lg font-semibold tracking-tight">Order details</h2>
            <div className="flex flex-col gap-3">
              <SettingRow icon={<Hash />} title="Content type" description={type.description} value={type.label} />
              <SettingRow icon={<Target />} title="Word count" description={order.quantity > 1 ? `${order.quantity} pieces` : "Single piece"} value={formatNumber(order.wordCount * order.quantity)} />
              <SettingRow icon={<Timer />} title="Turnaround" description={TURNAROUNDS[order.turnaround].hint} value={TURNAROUNDS[order.turnaround].label} />
              <SettingRow icon={<Gauge />} title="Writer tier" description={TIERS[order.tier].hint} value={TIERS[order.tier].label} />
              <SettingRow icon={<CalendarClock />} title="Due date" description="Estimated delivery" value={longDate(order.dueAt)} />
              {brandProfile && <SettingRow icon={<Palette />} title="Brand voice" description={brandProfile.name} href="/brand" value="View" />}
              {order.addOns.length > 0 && (
                <SettingRow icon={<Sparkles />} title="Add-ons" description={order.addOns.map((a) => ADD_ONS[a].label).join(", ")} value={order.addOns.length} />
              )}
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
              <span className="text-[13px] text-muted-foreground">Total</span>
              <span className="text-lg font-semibold tabular-nums">{formatCurrency(order.priceCents)}</span>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 text-[15px] font-semibold">Your team</h3>
            <ul className="flex flex-col gap-3">
              {[
                { p: writer, role: "Writer", icon: <PenLine className="size-3.5" /> },
                { p: editor, role: "Editor", icon: <Users className="size-3.5" /> },
              ].map(({ p, role, icon }) => (
                <li key={role} className="flex items-center gap-3">
                  {p ? <Avatar name={p.name} color={p.avatarColor} size={32} /> : <span className="size-8 rounded-full border border-dashed border-border-strong" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">{p?.name ?? "Being assigned"}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      {icon} {role}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 text-[15px] font-semibold">Timeline</h3>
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

          <p className="text-center text-xs text-muted-foreground">
            Questions about this order?{" "}
            <Link href="/help" className="font-medium text-foreground underline-offset-4 hover:underline">
              Contact support
            </Link>
          </p>
        </aside>
      </div>
    </PageContainer>
  );
}

export default streamed(OrderDetailPage);
