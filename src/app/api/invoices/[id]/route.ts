import { getInvoice, getSession } from "@/lib/data";
import { requireUser } from "@/lib/auth";
import { escapeHtml, htmlDocument } from "@/lib/export";
import { site } from "@/lib/site";
import { formatCurrency } from "@/lib/utils";

export async function GET(req: Request, ctx: RouteContext<"/api/invoices/[id]">) {
  const { id } = await ctx.params;
  try {
    await requireUser();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
  const { isStaff } = await getSession();
  const res = await getInvoice(id, { staff: isStaff && new URL(req.url).searchParams.get("scope") === "admin" });
  if (!res) return new Response("Not found", { status: 404 });
  const { invoice: inv, org } = res;
  const d = (iso: string) => new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  const body = `
    <p style="color:#ff3b1f;font-weight:600">${escapeHtml(site.name)}</p>
    <h1>Invoice ${escapeHtml(inv.number)}</h1>
    <p>Billed to <strong>${escapeHtml(org.name)}</strong><br>${escapeHtml(org.contact.email)}</p>
    <table><tr><th>Issued</th><td>${d(inv.issuedAt)}</td></tr><tr><th>Due</th><td>${d(inv.dueAt)}</td></tr><tr><th>Status</th><td style="text-transform:capitalize">${inv.status}</td></tr>
    <tr><th>Description</th><td>Content writing services</td></tr><tr><th>Amount</th><td><strong>${formatCurrency(inv.amountCents)}</strong></td></tr></table>
    <p style="margin-top:40px;color:#888;font-size:13px">Mock invoice — payments are not yet connected. Use your browser's Print → Save as PDF.</p>`;
  return new Response(htmlDocument(`Invoice ${inv.number}`, body), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
