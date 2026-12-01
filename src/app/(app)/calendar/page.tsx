import Link from "next/link";
import type { Metadata } from "next";
import { addDays, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { listOrders } from "@/lib/data";
import { STATUSES } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Calendar" };

const dot: Record<string, string> = {
  neutral: "bg-subtle-foreground",
  info: "bg-info",
  violet: "bg-violet",
  warning: "bg-warning",
  success: "bg-success",
  primary: "bg-primary",
  danger: "bg-danger",
};

async function CalendarPage(props: PageProps<"/calendar">) {
  const sp = await props.searchParams;
  const orders = await listOrders();
  const base = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? new Date(`${sp.m}-01T12:00:00`) : new Date();
  const monthStart = startOfMonth(base);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(endOfMonth(base), { weekStartsOn: 1 });
  const days: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) days.push(d);
  const key = (d: Date) => format(d, "yyyy-MM-dd");
  const byDay = new Map<string, typeof orders>();
  for (const o of orders) {
    if (o.status === "cancelled" || o.status === "draft") continue;
    const k = key(new Date(o.dueAt));
    byDay.set(k, [...(byDay.get(k) ?? []), o]);
  }
  const prev = format(addDays(monthStart, -1), "yyyy-MM");
  const next = format(addDays(endOfMonth(base), 1), "yyyy-MM");
  const todayKey = key(new Date());

  return (
    <PageContainer>
      <PageHeader
        title="Calendar"
        crumbs={[{ label: "Calendar" }, { label: format(base, "MMMM yyyy") }]}
        actions={
          <div className="flex items-center gap-1">
            <Button asChild size="icon" aria-label="Previous month">
              <Link href={`/calendar?m=${prev}`}>
                <ChevronLeft />
              </Link>
            </Button>
            <Button asChild>
              <Link href="/calendar">Today</Link>
            </Button>
            <Button asChild size="icon" aria-label="Next month">
              <Link href={`/calendar?m=${next}`}>
                <ChevronRight />
              </Link>
            </Button>
          </div>
        }
      />
      <Card className="overflow-hidden">
        <div className="grid grid-cols-7 border-b border-border bg-muted/50">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="px-3 py-2.5 text-xs font-medium text-muted-foreground">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const items = byDay.get(key(d)) ?? [];
            const inMonth = isSameMonth(d, base);
            return (
              <div
                key={key(d)}
                className={cn(
                  "min-h-28 border-border p-2 sm:min-h-32",
                  i % 7 !== 6 && "border-r",
                  i < days.length - 7 && "border-b",
                  !inMonth && "bg-muted/40",
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-xs",
                    key(d) === todayKey ? "bg-primary font-semibold text-primary-foreground" : inMonth ? "text-foreground" : "text-subtle-foreground",
                  )}
                >
                  {format(d, "d")}
                </span>
                <ul className="mt-1 flex flex-col gap-1">
                  {items.slice(0, 3).map((o) => (
                    <li key={o.id}>
                      <Link
                        href={`/orders/${o.id}`}
                        title={o.title}
                        className="flex items-center gap-1.5 rounded border border-border bg-card px-1.5 py-1 text-[11px] font-medium shadow-card transition hover:border-border-strong"
                      >
                        <span className={cn("size-1.5 shrink-0 rounded-full", dot[STATUSES[o.status].tone])} />
                        <span className="truncate">{o.title}</span>
                      </Link>
                    </li>
                  ))}
                  {items.length > 3 && <li className="px-1 text-[11px] text-muted-foreground">+{items.length - 3} more</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>
    </PageContainer>
  );
}

export default streamed(CalendarPage);
