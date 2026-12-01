import Link from "next/link";
import type { Metadata } from "next";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Clock3, FileCheck2, Plus, TrendingUp, Wallet, Zap } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { PageContainer, PageHeader, EmptyState } from "@/components/app/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/misc";
import { WordsChart } from "@/components/app/charts";
import { ContentTypeIcon, StatusBadge, shortDate } from "@/components/app/order-bits";
import { getDashboard, getSession } from "@/lib/data";
import { PIPELINE, STATUSES } from "@/lib/catalog";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Dashboard" };

async function DashboardPage() {
  const [{ user }, d] = await Promise.all([getSession(), getDashboard()]);
  const firstName = user.name.split(" ")[0];
  const pipelineCounts = PIPELINE.map((s) => ({
    status: s,
    count: d.orders.filter((o) => o.status === s || (s === "in_review" && o.status === "revision_requested")).length,
  }));
  const pipelineTotal = pipelineCounts.reduce((a, b) => a + b.count, 0) || 1;

  return (
    <PageContainer>
      <PageHeader
        title="Dashboard"
        crumbs={[{ label: `Welcome back, ${firstName}` }]}
        actions={
          <Button asChild variant="primary">
            <Link href="/orders/new">
              <Plus /> New order
            </Link>
          </Button>
        }
      />

      {/* KPIs */}
      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi icon={<Zap />} label="Active orders" value={formatNumber(d.active.length)} sub={`${d.needsReview.length} awaiting your review`} />
        <Kpi
          icon={<TrendingUp />}
          label={`Words delivered · ${d.chart.at(-1)?.month ?? ""}`}
          value={formatNumber(d.wordsThisMonth)}
          sub={
            d.chart.at(-2)?.words ? (
              <span className={cn("inline-flex items-center gap-1", d.wordsDelta >= 0 ? "text-success" : "text-muted-foreground")}>
                {d.wordsDelta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {Math.abs(Math.round(d.wordsDelta * 100))}% vs last month
              </span>
            ) : (
              "No deliveries last month"
            )
          }
        />
        <Kpi
          icon={<Clock3 />}
          label="Avg. turnaround"
          value={d.avgTurnaroundDays ? `${d.avgTurnaroundDays.toFixed(1)} days` : "—"}
          sub={d.avgTurnaroundDays ? `${Math.round(d.onTimeRate * 100)}% delivered on time` : "After your first delivery"}
        />
        <Kpi
          icon={<Wallet />}
          label="Account balance"
          value={formatCurrency(d.balanceCents, { whole: true })}
          sub={
            <Link href="/billing" className="font-medium text-foreground underline-offset-4 hover:underline">
              Add funds
            </Link>
          }
        />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left column */}
        <div className="flex flex-col gap-6 xl:col-span-2">
          {d.needsReview.length > 0 && (
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center gap-4 border-l-[3px] border-primary px-5 py-4">
                <span className="inline-flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
                  <FileCheck2 className="size-[18px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">
                    {d.needsReview.length} {d.needsReview.length === 1 ? "piece is" : "pieces are"} ready for your review
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{d.needsReview.map((o) => o.title).join(" · ")}</p>
                </div>
                <Button asChild size="sm">
                  <Link href={`/orders/${d.needsReview[0].id}`}>
                    Review now <ArrowRight />
                  </Link>
                </Button>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Words delivered" description="Last 6 months across all content types" />
            <CardBody className="pt-4">
              <WordsChart data={d.chart} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Production pipeline"
              description="Where every active order is right now"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/orders?view=board">
                    Board view <ArrowRight />
                  </Link>
                </Button>
              }
            />
            <CardBody>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                {pipelineCounts.map(({ status, count }, i) => (
                  <div
                    key={status}
                    className={cn("h-full", ["bg-border-strong", "bg-info", "bg-violet", "bg-primary", "bg-success"][i])}
                    style={{ width: `${(count / pipelineTotal) * 100}%` }}
                  />
                ))}
              </div>
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {pipelineCounts.map(({ status, count }, i) => (
                  <li key={status}>
                    <Link
                      href={`/orders?status=${status}`}
                      className="block rounded-lg border border-border p-3 transition hover:border-border-strong hover:bg-accent/40"
                    >
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className={cn("size-2 rounded-full", ["bg-border-strong", "bg-info", "bg-violet", "bg-primary", "bg-success"][i])} />
                        {STATUSES[status].label}
                      </span>
                      <span className="mt-1 block text-xl font-semibold tabular-nums">{count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Recent orders"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/orders">
                    View all <ArrowRight />
                  </Link>
                </Button>
              }
            />
            {d.orders.length === 0 && (
              <EmptyState
                className="mt-3 border-0 py-10"
                icon={<FileCheck2 />}
                title="No orders yet"
                description="Place your first order and track it here from brief to delivery."
                action={
                  <Button asChild variant="primary" size="sm">
                    <Link href="/orders/new">
                      <Plus /> New order
                    </Link>
                  </Button>
                }
              />
            )}
            <ul className="mt-3 divide-y divide-border">
              {d.orders.slice(0, 5).map((o) => (
                <li key={o.id}>
                  <Link href={`/orders/${o.id}`} className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-muted/50">
                    <ContentTypeIcon type={o.contentType} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{o.title}</p>
                      <p className="text-xs text-muted-foreground">
                        #{o.number} · {formatNumber(o.wordCount * o.quantity)} words · Due {shortDate(o.dueAt)}
                      </p>
                    </div>
                    <div className="hidden w-28 sm:block">
                      <Progress value={o.progress} tone={o.status === "completed" ? "success" : "primary"} />
                    </div>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Upcoming deadlines" />
            {d.upcoming.length ? (
              <ul className="flex flex-col gap-2.5 p-5">
                {d.upcoming.map((o) => {
                  const date = new Date(o.dueAt);
                  return (
                    <li key={o.id}>
                      <Link
                        href={`/orders/${o.id}`}
                        className="flex items-center gap-3.5 rounded-lg border border-border px-3.5 py-3 shadow-card transition hover:border-border-strong"
                      >
                        <span className="flex w-10 shrink-0 flex-col items-center rounded-md border border-border bg-muted py-1 leading-none">
                          <span className="text-[10px] font-medium uppercase text-muted-foreground">
                            {date.toLocaleString("en-US", { month: "short", timeZone: "UTC" })}
                          </span>
                          <span className="mt-0.5 text-base font-semibold">{date.getUTCDate()}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium">{o.title}</span>
                          <span className="block text-xs text-muted-foreground">{STATUSES[o.status].label}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={<Clock3 />} title="Nothing due" description="You have no active orders." />
            )}
          </Card>

          <Card>
            <CardHeader title="Activity" />
            {d.activity.length === 0 && <EmptyState className="border-0" icon={<TrendingUp />} title="No activity yet" description="Updates on your orders will show up here." />}
            <ol hidden={d.activity.length === 0} className="relative mx-5 my-5 flex flex-col gap-5 border-l border-border pl-5">
              {d.activity.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[25px] top-1 size-2.5 rounded-full border-2 border-card bg-foreground ring-1 ring-border" />
                  <p className="text-[13px]">
                    <span className="font-medium">{e.actor}</span> <span className="text-muted-foreground">{e.message.charAt(0).toLowerCase() + e.message.slice(1)}</span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{e.orderTitle}</p>
                  <p className="mt-0.5 text-[11px] text-subtle-foreground">{formatDistanceToNowStrict(new Date(e.at), { addSuffix: true })}</p>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="overflow-hidden bg-rail text-white">
            <CardBody>
              <p className="text-[13px] font-semibold">Need something fast?</p>
              <p className="mt-1 text-xs text-white/60">Rush orders are delivered in 48 hours by our senior writers.</p>
              <Button asChild variant="primary" size="sm" className="mt-4">
                <Link href="/orders/new?turnaround=rush">
                  Start a rush order <ArrowRight />
                </Link>
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}

function Kpi({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: React.ReactNode }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs text-muted-foreground sm:text-[13px]">{label}</p>
        <span className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-card shadow-card [&_svg]:size-4">{icon}</span>
      </div>
      <p className="mt-3 text-[22px] font-semibold sm:text-[26px] tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </Card>
  );
}

export default streamed(DashboardPage);
