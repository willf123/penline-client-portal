import { ADD_ONS, TIERS, TURNAROUNDS, contentType } from "./catalog";
import type { AddOnId, ContentTypeId, QualityTier, Turnaround } from "./types";

export interface QuoteInput {
  contentType: ContentTypeId;
  wordCount: number;
  quantity: number;
  turnaround: Turnaround;
  tier: QualityTier;
  addOns: readonly AddOnId[];
}

export interface QuoteLine {
  label: string;
  cents: number;
}

export interface Quote {
  lines: QuoteLine[];
  subtotalCents: number;
  totalCents: number;
  totalWords: number;
  effectiveRateCents: number;
}

/**
 * Per-word pricing. Base = rate × words × quantity; tier and turnaround are
 * multipliers on the base; add-ons are per-word or flat-per-piece.
 * All maths in cents, rounded once per line to avoid float drift.
 */
export type RateTable = Partial<Record<ContentTypeId, number>>;

export function quote(input: QuoteInput, rates: RateTable = {}): Quote {
  const type = contentType(input.contentType);
  const words = Math.max(0, Math.round(input.wordCount));
  const qty = Math.max(1, Math.round(input.quantity));
  const totalWords = words * qty;

  const rate = rates[input.contentType] ?? type.rateCents;
  const base = Math.round(rate * totalWords);
  const lines: QuoteLine[] = [
    { label: `${type.label} · ${totalWords.toLocaleString("en-US")} words`, cents: base },
  ];

  const tier = TIERS[input.tier];
  if (tier.multiplier !== 1) {
    lines.push({ label: `${tier.label} writer`, cents: Math.round(base * (tier.multiplier - 1)) });
  }

  const ta = TURNAROUNDS[input.turnaround];
  if (ta.multiplier !== 1) {
    lines.push({ label: `${ta.label} turnaround`, cents: Math.round(base * (ta.multiplier - 1)) });
  }

  for (const id of input.addOns) {
    const a = ADD_ONS[id];
    const cents = a.perWordCents ? Math.round(a.perWordCents * totalWords) : (a.flatCents ?? 0) * qty;
    lines.push({ label: a.label, cents });
  }

  const subtotalCents = lines.reduce((s, l) => s + l.cents, 0);
  return {
    lines,
    subtotalCents,
    totalCents: subtotalCents,
    totalWords,
    effectiveRateCents: totalWords ? subtotalCents / totalWords : 0,
  };
}

/** Business-day due date estimate. */
export function estimateDueDate(turnaround: Turnaround, from = new Date()) {
  let days = TURNAROUNDS[turnaround].days;
  const d = new Date(from);
  while (days > 0) {
    d.setDate(d.getDate() + 1);
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) days--;
  }
  return d;
}
