"use client";

import * as React from "react";
import { useAction } from "@/components/app/use-action";
import { updateRatesAction } from "@/lib/actions/admin";
import type { ContentTypeId } from "@/lib/types";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TBody, THead, Td, Th, Tr } from "@/components/ui/table";
import { ContentTypeIcon } from "@/components/app/order-bits";
import { ADD_ONS, CONTENT_TYPES, TIERS, TURNAROUNDS } from "@/lib/catalog";
import { formatCurrency } from "@/lib/utils";

export function PricingEditor({ rates: saved }: { rates: Record<ContentTypeId, number> }) {
  const toStrings = (r: Record<string, number>) => Object.fromEntries(CONTENT_TYPES.map((c) => [c.id, ((r[c.id] ?? c.rateCents) / 100).toFixed(2)]));
  const [rates, setRates] = React.useState(() => toStrings(saved));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const save = useAction(updateRatesAction, {
    success: "Rates updated",
    successDescription: "New orders will use these prices.",
    onSuccess: () => setErrors({}),
    onError: (r) => setErrors(r.fieldErrors ?? {}),
  });
  const dirty = CONTENT_TYPES.some((c) => Math.round(Number(rates[c.id]) * 100) !== (saved[c.id] ?? c.rateCents));

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card className="overflow-hidden">
        <CardHeader title="Base rates" description="Price per word, before tier, turnaround and add-ons." />
        <div className="mt-4">
          <Table>
            <THead>
              <tr>
                <Th>Content type</Th>
                <Th className="hidden md:table-cell">Default length</Th>
                <Th className="w-40">Rate / word</Th>
                <Th className="hidden text-right sm:table-cell">Default price</Th>
              </tr>
            </THead>
            <TBody>
              {CONTENT_TYPES.map((c) => {
                const rate = Number(rates[c.id]) || 0;
                return (
                  <Tr key={c.id}>
                    <Td>
                      <span className="flex items-center gap-3">
                        <ContentTypeIcon type={c.id} />
                        <span className="font-medium">{c.label}</span>
                      </span>
                    </Td>
                    <Td className="hidden text-muted-foreground md:table-cell">{c.defaultWords.toLocaleString()} words</Td>
                    <Td>
                      <Input
                        aria-label={`${c.label} rate per word`}
                        inputMode="decimal"
                        value={rates[c.id]}
                        onChange={(e) => setRates((r) => ({ ...r, [c.id]: e.target.value.replace(/[^\d.]/g, "") }))}
                        icon={<span className="text-[13px] text-muted-foreground">$</span>}
                        className="h-9 tabular-nums"
                        aria-invalid={!!errors[c.id]}
                      />
                      {errors[c.id] && <p className="mt-1 text-xs text-danger">{errors[c.id]}</p>}
                    </Td>
                    <Td className="hidden text-right font-medium tabular-nums sm:table-cell">{formatCurrency(Math.round(rate * 100 * c.defaultWords))}</Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        </div>
        <CardFooter>
          <Button
            variant="primary"
            disabled={!dirty || save.pending}
            onClick={() => save.execute(Object.fromEntries(CONTENT_TYPES.map((c) => [c.id, Math.round(Number(rates[c.id]) * 100)])))}
          >
            {save.pending ? "Saving…" : "Save rates"}
          </Button>
          <Button disabled={!dirty} onClick={() => (setRates(toStrings(saved)), setErrors({}))}>
            Discard changes
          </Button>
          <Button variant="ghost" onClick={() => setRates(Object.fromEntries(CONTENT_TYPES.map((c) => [c.id, (c.rateCents / 100).toFixed(2)])))}>
            Restore defaults
          </Button>
        </CardFooter>
      </Card>

      <aside className="flex flex-col gap-6">
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Multipliers</h2>
          <ul className="flex flex-col gap-3">
            {Object.values(TURNAROUNDS).map((t) => (
              <Row key={t.label} title={`${t.label} turnaround`} sub={t.hint} value={`×${t.multiplier.toFixed(2)}`} />
            ))}
            {Object.values(TIERS).map((t) => (
              <Row key={t.label} title={`${t.label} writer`} sub={t.hint} value={`×${t.multiplier.toFixed(2)}`} />
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Add-ons</h2>
          <ul className="flex flex-col gap-3">
            {Object.values(ADD_ONS).map((a) => (
              <Row
                key={a.label}
                title={a.label}
                sub={a.hint}
                value={a.perWordCents ? `$${(a.perWordCents / 100).toFixed(2)}/w` : formatCurrency(a.flatCents ?? 0, { whole: true })}
              />
            ))}
          </ul>
        </Card>
      </aside>
    </div>
  );
}

function Row({ title, sub, value }: { title: string; sub: string; value: string }) {
  return (
    <li className="flex items-center gap-3 rounded-lg border border-border px-4 py-3 shadow-card">
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{sub}</span>
      </span>
      <span className="text-[13px] font-semibold tabular-nums">{value}</span>
    </li>
  );
}
