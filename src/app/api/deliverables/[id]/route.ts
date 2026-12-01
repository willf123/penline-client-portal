import { getDeliverable, getSession } from "@/lib/data";
import { requireUser } from "@/lib/auth";
import { htmlDocument, markdownToHtml, safeFilename } from "@/lib/export";

const FORMATS = {
  md: { type: "text/markdown; charset=utf-8", ext: "md" },
  txt: { type: "text/plain; charset=utf-8", ext: "txt" },
  html: { type: "text/html; charset=utf-8", ext: "html" },
} as const;

export async function GET(req: Request, ctx: RouteContext<"/api/deliverables/[id]">) {
  const { id } = await ctx.params;
  const url = new URL(req.url);
  const format = (url.searchParams.get("format") ?? "md") as keyof typeof FORMATS;
  if (!(format in FORMATS)) return new Response("Unsupported format", { status: 400 });
  try {
    await requireUser();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
  const { isStaff } = await getSession();
  const dlv = await getDeliverable(id, { staff: isStaff && url.searchParams.get("scope") === "admin" });
  if (!dlv) return new Response("Not found", { status: 404 });

  const body =
    format === "html"
      ? htmlDocument(dlv.title, markdownToHtml(dlv.body))
      : format === "txt"
        ? dlv.body.replace(/^#+ /gm, "").replace(/\*\*(.+?)\*\*/g, "$1")
        : dlv.body;
  const filename = `${safeFilename(dlv.title)}-v${dlv.version}.${FORMATS[format].ext}`;
  return new Response(body, {
    headers: {
      "Content-Type": FORMATS[format].type,
      "Content-Disposition": `${url.searchParams.get("inline") ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
