import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name}: order, track and approve written content`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview card in the app's style: black panel, red-orange accent. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0a0a0a", color: "#fff", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="56" height="56" viewBox="0 0 32 32">
            <path d="M4 27 15.5 5h6.5L10.5 27H4Z" fill="#ff3b1f" />
            <path d="M14 27 25.5 5H30L18.5 27H14Z" fill="#ffffff" />
          </svg>
          <span style={{ fontSize: 40, fontWeight: 700 }}>{site.name}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, display: "flex", flexWrap: "wrap" }}>
            Order, track and approve your content&nbsp;<span style={{ color: "#ff3b1f" }}>in one place.</span>
          </div>
          <div style={{ fontSize: 28, color: "rgba(255,255,255,0.6)" }}>Next.js 16 · Supabase with Row Level Security · Tailwind CSS</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "rgba(255,255,255,0.5)" }}>{`A full-stack portfolio project by ${site.author}`}</div>
      </div>
    ),
    size,
  );
}
