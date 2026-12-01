"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatNumber } from "@/lib/utils";

export function WordsChart({ data }: { data: { month: string; words: number }[] }) {
  const lastIdx = data.length - 1;
  const empty = data.every((d) => d.words === 0);
  return (
    <div className="relative h-[220px] w-full">
      {empty && (
        <p className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pb-6 text-[13px] text-muted-foreground">
          <span className="rounded-md bg-card px-2.5 py-1">No words delivered yet</span>
        </p>
      )}
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} dy={6} />
          {/* Whole-word ticks; with no data, a 0–1K scale instead of 0–4. Otherwise Recharts picks round ticks. */}
          <YAxis allowDecimals={false} domain={empty ? [0, 1000] : undefined} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickFormatter={(v) => formatCompact(v)} width={44} />
          <Tooltip
            cursor={{ fill: "var(--accent)" }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-pop">
                  <p className="font-medium">{label}</p>
                  <p className="mt-0.5 text-muted-foreground">{formatNumber(Number(payload[0].value))} words</p>
                </div>
              ) : null
            }
          />
          <Bar
            dataKey="words"
            radius={[5, 5, 0, 0]}
            shape={(props: unknown) => {
              const p = props as { x: number; y: number; width: number; height: number; index: number };
              return (
                <rect
                  x={p.x}
                  y={p.y}
                  width={p.width}
                  height={p.height}
                  rx={5}
                  fill={p.index === lastIdx ? "var(--primary)" : "var(--foreground)"}
                  opacity={p.index === lastIdx ? 1 : 0.88}
                />
              );
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
