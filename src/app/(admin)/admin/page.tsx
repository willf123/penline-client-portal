import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, ArrowRight, CircleDollarSign, Inbox, Layers, UserPlus } from "lucide-react";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, OrgLogo, Progress } from "@/components/ui/misc";
import { WordsChart } from "@/components/app/charts";
import { StatusBadge, shortDate } from "@/components/app/order-bits";
import { adminOverview } from "@/lib/data";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Admin overview" };

async function AdminOverviewPage() {
  const d = await adminOverview();
  const orgName = (id: string) => d.orgs.find((o) => o.id === id)!;
  const queue = [...d.unassigned, ...d.active.filter((o) => o.status !== "submitted")].slice(0, 6);

  return (
    <PageContainer>
      <PageHeader
        title="Overview"
        crumbs={[{ label: "Admin" }, { label: "Overview" }]}
        actions={
          <Button asChild variant="primary">
            <Link href="/admin/clients/new">
              <UserPlus /> New client
            </Link>
          </Button>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Key metrics">
        <Kpi icon={<Layers />} label="Active orders" value={formatNumber(d.active.length)} sub={`${formatCurrency(d.pipelineCents, { whole: true })} in pipeline`} />
        <Kpi icon={<Inbox />} label="Needs assignment" value={formatNumber(d.unassigned.length)} sub="Submitted, no writer yet" accent={d.unassigned.length > 0} />
        <Kpi icon={<AlertTriangle />} label="At risk / overdue" value={formatNumber(d.overdue.length)} sub="Past due, not delivered" accent={d.overdue.length > 0} />
        <Kpi icon={<CircleDollarSign />} label="Revenue (completed)" value={formatCurrency(d.revenueCents, { whole: true })} sub={`${d.orgs.length} clients`} />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="flex flex-col gap-6 xl:col-span-2">
          <Card>
            <CardHeader
              title="Assignment queue"
              description="New orders waiting for a writer"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/orders?group=active">
                    All orders <ArrowRight />
                  </Link>
                </Button>
              }
            />
            {queue.length === 0 && (
              <EmptyState
                className="mt-3 border-0 py-10"
                icon={<Inbox />}
                title="Nothing to assign"
                description="New client orders will appear here as soon as they're placed."
                action={
                  <Button asChild size="sm">
                    <Link href="/admin/settings">Load sample data</Link>
                  </Button>
                }
              />
            )}
            <ul className="mt-3 divide-y divide-border">
              {queue.map((o) => {
                const org = orgName(o.orgId);
                return (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-muted/50">
                      <OrgLogo name={org.name} color={org.logoColor} size={28} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium">{o.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {org.name} · #{o.number} · {formatNumber(o.wordCount * o.quantity)} words · Due {shortDate(o.dueAt)}
                        </p>
                      </div>
                      <StatusBadge status={o.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Words delivered" description="All clients, last 6 months" />
            <CardBody className="pt-4">
              <WordsChart data={d.chart} />
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader
            title="Writer capacity"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/writers">
                  Manage <ArrowRight />
                </Link>
              </Button>
            }
          />
          <ul className="flex flex-col gap-4 p-5">
            {d.staff.map((s) => {
              const load = Math.min(100, Math.round((s.activeOrders / 6) * 100));
              return (
                <li key={s.id} className="flex items-center gap-3">
                  <Avatar name={s.name} color={s.avatarColor} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[13px] font-medium">{s.name}</p>
                      <span className="text-xs tabular-nums text-muted-foreground">{s.activeOrders} active</span>
                    </div>
                    <Progress value={load} className="mt-1.5" tone={load > 80 ? "primary" : "dark"} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </PageContainer>
  );
}

function Kpi({ icon, label, value, sub, accent }: { icon: React.ReactNode; label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs text-muted-foreground sm:text-[13px]">{label}</p>
        <span className={`inline-flex size-8 items-center justify-center rounded-md border shadow-card [&_svg]:size-4 ${accent ? "border-primary/20 bg-primary-soft text-primary" : "border-border bg-card"}`}>
          {icon}
        </span>
      </div>
      <p className="mt-3 text-[22px] font-semibold sm:text-[26px] tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </Card>
  );
}

export default streamed(AdminOverviewPage);
