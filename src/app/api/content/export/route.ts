import { listDeliveredContent } from "@/lib/data";
import { requireUser } from "@/lib/auth";

export async function GET() {
  try {
    await requireUser();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
  const items = await listDeliveredContent();
  const md = items.map((d) => `<!-- Order #${d.order.number} · v${d.version} · ${d.deliveredAt.slice(0, 10)} -->\n\n${d.body.trim()}`).join("\n\n---\n\n");
  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="content-library-${new Date().toISOString().slice(0, 10)}.md"`,
      "Cache-Control": "private, no-store",
    },
  });
}
