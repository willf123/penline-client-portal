/** CSV cell: quoted, with formula-injection protection (=, +, -, @, tab, CR). */
export function csvCell(v: unknown) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(rows: unknown[][]) {
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export function safeFilename(name: string) {
  return name.replace(/[^a-z0-9-_ ]+/gi, "").trim().replace(/\s+/g, "-").slice(0, 80) || "download";
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Minimal, safe Markdown → HTML for deliverable downloads (escapes first, then formats). */
export function markdownToHtml(md: string) {
  const lines = escapeHtml(md).split(/\r?\n/);
  const out: string[] = [];
  let list: "ol" | "ul" | null = null;
  const inline = (t: string) => t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
  const closeList = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };
  for (const line of lines) {
    let m;
    if ((m = line.match(/^(#{1,3}) (.*)/))) {
      closeList();
      out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`);
    } else if ((m = line.match(/^\d+\. (.*)/))) {
      if (list !== "ol") {
        closeList();
        out.push("<ol>");
        list = "ol";
      }
      out.push(`<li>${inline(m[1])}</li>`);
    } else if ((m = line.match(/^[-*] (.*)/))) {
      if (list !== "ul") {
        closeList();
        out.push("<ul>");
        list = "ul";
      }
      out.push(`<li>${inline(m[1])}</li>`);
    } else if ((m = line.match(/^&gt; (.*)/))) {
      closeList();
      out.push(`<blockquote>${inline(m[1])}</blockquote>`);
    } else if (line.trim()) {
      closeList();
      out.push(`<p>${inline(line)}</p>`);
    } else closeList();
  }
  closeList();
  return out.join("\n");
}

/**
 * Headers for HTML documents we serve from our own origin (deliverables, invoices).
 * Defense in depth on top of escaping: no scripts, no network, and a sandboxed
 * (opaque) origin so the page can never read the app's cookies or storage.
 */
export const DOCUMENT_HEADERS = {
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox allow-modals",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "private, no-store",
} as const;

export function htmlDocument(title: string, body: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title>
<style>body{font:16px/1.65 -apple-system,Segoe UI,Inter,sans-serif;max-width:720px;margin:48px auto;padding:0 24px;color:#0a0a0a}h1{font-size:30px;line-height:1.2}h2{margin-top:2em}blockquote{border-left:3px solid #ff3b1f;margin:1.5em 0;padding-left:16px;color:#555}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #eee;text-align:left}@media print{body{margin:0}}</style></head><body>${body}</body></html>`;
}
