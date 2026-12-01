"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownUp, Columns3, FileText, List, Search, SlidersHorizontal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/controls";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { Table, TBody, THead, Td, Th, Tr } from "@/components/ui/table";
import { Avatar, OrgLogo, Progress } from "@/components/ui/misc";
import { ContentTypeIcon, StatusBadge, shortDate } from "./order-bits";
import { EmptyState } from "./page";
import { CONTENT_TYPES, PIPELINE, STATUSES, contentType } from "@/lib/catalog";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import type { Order, OrderStatus } from "@/lib/types";
import { toast } from "sonner";
import { adminSetStatusAction } from "@/lib/actions/admin";

const GROUPS: Record<string, { label: string; statuses?: OrderStatus[] }> = {
  all: { label: "All" },
  active: { label: "Active", statuses: ["submitted", "in_progress", "in_review", "revision_requested", "on_hold"] },
  review: { label: "Needs review", statuses: ["delivered"] },
  completed: { label: "Completed", statuses: ["completed"] },
  drafts: { label: "Drafts", statuses: ["draft"] },
};

type SortKey = "newest" | "due" | "price" | "words";

export interface OrdersViewProps {
  orders: Order[];
  basePath: string; // "/orders" or "/admin/orders"
  orgs?: Record<string, { name: string; logoColor: string }>;
  people?: Record<string, { name: string; avatarColor: string }>;
  /** Staff only: drag cards between board columns to change status. */
  draggable?: boolean;
}

export function OrdersView({ orders, basePath, orgs, people, draggable }: OrdersViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const view = params.get("view") === "board" ? "board" : "table";
  const group = (params.get("group") as keyof typeof GROUPS) ?? "all";
  const statusParam = params.get("status") as OrderStatus | null;
  const typeParam = params.get("type") ?? "all";
  const sort = (params.get("sort") as SortKey) ?? "newest";
  const [q, setQ] = React.useState(params.get("q") ?? "");

  const setParam = React.useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (value === null || value === "" || value === "all") next.delete(key);
      else next.set(key, value);
      if (key === "group") next.delete("status");
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  // Debounced URL sync for search
  React.useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q) setParam("q", q);
    }, 250);
    return () => clearTimeout(t);
  }, [q, params, setParam]);

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    const statuses = statusParam ? [statusParam] : GROUPS[group]?.statuses;
    const list = orders.filter((o) => {
      if (statuses && !statuses.includes(o.status)) return false;
      if (typeParam !== "all" && o.contentType !== typeParam) return false;
      if (needle) {
        const org = orgs?.[o.orgId]?.name ?? "";
        if (!`${o.title} #${o.number} ${o.keywords.join(" ")} ${org}`.toLowerCase().includes(needle)) return false;
      }
      return true;
    });
    const by: Record<SortKey, (a: Order, b: Order) => number> = {
      newest: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
      due: (a, b) => +new Date(a.dueAt) - +new Date(b.dueAt),
      price: (a, b) => b.priceCents - a.priceCents,
      words: (a, b) => b.wordCount * b.quantity - a.wordCount * a.quantity,
    };
    return [...list].sort(by[sort]);
  }, [orders, q, statusParam, group, typeParam, sort, orgs]);

  const counts = React.useMemo(
    () =>
      Object.fromEntries(
        Object.entries(GROUPS).map(([k, g]) => [k, g.statuses ? orders.filter((o) => g.statuses!.includes(o.status)).length : orders.length]),
      ),
    [orders],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={statusParam ? "" : group} onValueChange={(v) => setParam("group", v)}>
          <TabsList className="max-w-full overflow-x-auto">
            {Object.entries(GROUPS).map(([k, g]) => (
              <TabsTrigger key={k} value={k} aria-controls="orders-results">
                {g.label}
                <span className="rounded bg-muted px-1.5 text-[11px] tabular-nums text-muted-foreground">{counts[k]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-64">
            <Input
              icon={<Search />}
              placeholder="Search orders…"
              name="q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search orders"
              className="h-9"
            />
          </div>
          <div className="w-44">
            <Select
              aria-label="Filter by content type"
              icon={<SlidersHorizontal />}
              value={typeParam}
              onValueChange={(v) => setParam("type", v)}
              className="h-9"
              options={[{ value: "all", label: "All types" }, ...CONTENT_TYPES.map((c) => ({ value: c.id, label: c.label }))]}
            />
          </div>
          <div className="w-40">
            <Select
              aria-label="Sort orders"
              icon={<ArrowDownUp />}
              value={sort}
              onValueChange={(v) => setParam("sort", v === "newest" ? null : v)}
              className="h-9"
              options={[
                { value: "newest", label: "Newest" },
                { value: "due", label: "Due date" },
                { value: "price", label: "Price" },
                { value: "words", label: "Word count" },
              ]}
            />
          </div>
          <div className="inline-flex rounded-md border border-border bg-card p-0.5 shadow-card" role="group" aria-label="View">
            {(
              [
                ["table", List, "Table view"],
                ["board", Columns3, "Board view"],
              ] as const
            ).map(([v, Icon, label]) => (
              <button
                key={v}
                type="button"
                aria-label={label}
                aria-pressed={view === v}
                onClick={() => setParam("view", v === "table" ? null : v)}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-[5px] text-muted-foreground transition hover:text-foreground",
                  view === v && "bg-accent text-foreground",
                )}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {statusParam && (
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          Filtered by status: <StatusBadge status={statusParam} />
          <button type="button" onClick={() => setParam("status", null)} className="font-medium text-foreground underline-offset-4 hover:underline">
            Clear
          </button>
        </div>
      )}

      {/* The tabs filter this one region (they're not separate panels), so they all point here. */}
      <div id="orders-results">
        {filtered.length === 0 ? (
          <Card>
            <EmptyState icon={<FileText />} title="No orders match" description="Try a different search or filter." />
          </Card>
        ) : view === "table" ? (
          <OrdersTable orders={filtered} basePath={basePath} orgs={orgs} people={people} />
        ) : (
          <OrdersBoard orders={filtered} basePath={basePath} orgs={orgs} draggable={draggable} />
        )}
      </div>
    </div>
  );
}

function OrdersTable({ orders, basePath, orgs, people }: OrdersViewProps) {
  return (
    <Card className="overflow-hidden">
      <Table>
        <THead>
          <tr>
            <Th>Order</Th>
            {orgs && <Th>Client</Th>}
            <Th>Status</Th>
            <Th className="hidden md:table-cell">Progress</Th>
            <Th className="hidden lg:table-cell">Words</Th>
            {people && <Th className="hidden lg:table-cell">Writer</Th>}
            <Th>Due</Th>
            <Th className="text-right">Price</Th>
          </tr>
        </THead>
        <TBody>
          {orders.map((o) => {
            const writer = o.writerId ? people?.[o.writerId] : undefined;
            return (
              <Tr key={o.id} className="group relative cursor-pointer">
                <Td>
                  <Link href={`${basePath}/${o.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                    <ContentTypeIcon type={o.contentType} />
                    <span className="min-w-0">
                      <span className="block max-w-[340px] truncate font-medium">{o.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        #{o.number} · {contentType(o.contentType).label}
                      </span>
                    </span>
                  </Link>
                </Td>
                {orgs && (
                  <Td>
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <OrgLogo name={orgs[o.orgId].name} color={orgs[o.orgId].logoColor} size={20} />
                      {orgs[o.orgId].name}
                    </span>
                  </Td>
                )}
                <Td>
                  <StatusBadge status={o.status} />
                </Td>
                <Td className="hidden md:table-cell">
                  <div className="flex w-28 items-center gap-2">
                    <Progress value={o.progress} tone={o.status === "completed" ? "success" : "primary"} />
                    <span className="w-8 text-right text-xs tabular-nums text-muted-foreground">{o.progress}%</span>
                  </div>
                </Td>
                <Td className="hidden tabular-nums lg:table-cell">{formatNumber(o.wordCount * o.quantity)}</Td>
                {people && (
                  <Td className="hidden lg:table-cell">
                    {writer ? (
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <Avatar name={writer.name} color={writer.avatarColor} size={22} />
                        {writer.name}
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-warning">Unassigned</span>
                    )}
                  </Td>
                )}
                <Td className="whitespace-nowrap text-muted-foreground">{shortDate(o.dueAt)}</Td>
                <Td className="text-right font-medium tabular-nums">{formatCurrency(o.priceCents)}</Td>
              </Tr>
            );
          })}
        </TBody>
      </Table>
      <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
        <span>
          Showing {orders.length} {orders.length === 1 ? "order" : "orders"}
        </span>
        <span className="tabular-nums">
          {formatNumber(orders.reduce((s, o) => s + o.wordCount * o.quantity, 0))} words · {formatCurrency(orders.reduce((s, o) => s + o.priceCents, 0))}
        </span>
      </div>
    </Card>
  );
}

function OrdersBoard({ orders, basePath, orgs, draggable }: OrdersViewProps) {
  const [optimistic, move] = React.useOptimistic(orders, (state, m: { id: string; status: OrderStatus }) =>
    state.map((o) => (o.id === m.id ? { ...o, status: m.status, progress: STATUSES[m.status].progress } : o)),
  );
  const [, startTransition] = React.useTransition();
  const [over, setOver] = React.useState<OrderStatus | null>(null);

  const drop = (status: OrderStatus, id: string) => {
    const o = orders.find((x) => x.id === id);
    if (!o || o.status === status) return;
    startTransition(async () => {
      move({ id, status });
      const res = await adminSetStatusAction(id, status);
      if (res.ok) toast.success(`#${o.number} moved to ${STATUSES[status].label}`);
      else toast.error(res.error);
    });
  };

  const columns = PIPELINE.map((status) => ({
    status,
    items: optimistic.filter((o) => o.status === status || (status === "in_review" && o.status === "revision_requested")),
  }));
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 scrollbar-thin sm:mx-0 sm:px-0">
      {draggable && <p className="mb-3 text-xs text-muted-foreground">Drag cards between columns to change status.</p>}
      <div className="grid min-w-[1100px] grid-cols-5 gap-4">
        {columns.map(({ status, items }) => (
          <section
            key={status}
            aria-label={STATUSES[status].label}
            className={cn("flex flex-col rounded-lg bg-muted/60 p-2 transition-colors", over === status && "bg-primary-soft ring-1 ring-primary/30")}
            onDragOver={draggable ? (e) => (e.preventDefault(), setOver(status)) : undefined}
            onDragLeave={draggable ? () => setOver((s) => (s === status ? null : s)) : undefined}
            onDrop={
              draggable
                ? (e) => {
                    e.preventDefault();
                    setOver(null);
                    drop(status, e.dataTransfer.getData("text/order-id"));
                  }
                : undefined
            }
          >
            <header className="flex items-center justify-between px-2 py-2">
              <StatusBadge status={status} />
              <span className="text-xs tabular-nums text-muted-foreground">{items.length}</span>
            </header>
            <ul className="flex min-h-16 flex-col gap-2">
              {items.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`${basePath}/${o.id}`}
                    draggable={draggable}
                    onDragStart={draggable ? (e) => (e.dataTransfer.setData("text/order-id", o.id), (e.dataTransfer.effectAllowed = "move")) : undefined}
                    className={cn(
                      "block rounded-lg border border-border bg-card p-3.5 shadow-card transition hover:-translate-y-px hover:border-border-strong",
                      draggable && "cursor-grab active:cursor-grabbing",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 text-[13px] font-medium leading-snug">{o.title}</p>
                      <ContentTypeIcon type={o.contentType} className="size-7" />
                    </div>
                    {orgs && <p className="mt-1 text-xs text-muted-foreground">{orgs[o.orgId].name}</p>}
                    {o.status === "revision_requested" && (
                      <span className="mt-2 inline-block">
                        <StatusBadge status="revision_requested" />
                      </span>
                    )}
                    <Progress value={o.progress} className="mt-3 h-1" tone={o.status === "completed" ? "success" : "primary"} />
                    <div className="mt-2.5 flex items-center justify-between text-xs text-muted-foreground">
                      <span>#{o.number}</span>
                      <span>Due {shortDate(o.dueAt)}</span>
                    </div>
                  </Link>
                </li>
              ))}
              {items.length === 0 && <li className="px-2 py-6 text-center text-xs text-subtle-foreground">Nothing here</li>}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
