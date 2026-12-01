import { listAllOrders, listOrders, listOrganizations } from "@/lib/data";
import { requireStaff, requireUser } from "@/lib/auth";
import { STATUSES, contentType } from "@/lib/catalog";
import { toCsv } from "@/lib/export";

export async function GET(req: Request) {
  const admin = new URL(req.url).searchParams.get("scope") === "admin";
  try {
    if (admin) await requireStaff();
    else await requireUser();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
  const [orders, orgs] = await Promise.all([admin ? listAllOrders() : listOrders(), listOrganizations()]);
  const header = ["Order #", ...(admin ? ["Client"] : []), "Title", "Type", "Status", "Words", "Quantity", "Turnaround", "Price (USD)", "Created", "Due"];
  const rows = orders.map((o) => [
    o.number,
    ...(admin ? [orgs.find((g) => g.id === o.orgId)?.name ?? ""] : []),
    o.title,
    contentType(o.contentType).label,
    STATUSES[o.status].label,
    o.wordCount,
    o.quantity,
    o.turnaround,
    (o.priceCents / 100).toFixed(2),
    o.createdAt.slice(0, 10),
    o.dueAt.slice(0, 10),
  ]);
  const date = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + toCsv([header, ...rows]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
