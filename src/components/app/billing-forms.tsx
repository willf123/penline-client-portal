"use client";

import * as React from "react";
import { BellRing, FileText, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlay";
import { useAction } from "./use-action";
import { addFundsAction, updateBillingSettingsAction } from "@/lib/actions/client";
import { cn, formatCurrency } from "@/lib/utils";
import type { BillingSettings } from "@/lib/types";

const PRESETS = [25_000, 50_000, 100_000, 250_000];

export function AddFundsDialog() {
  const [open, setOpen] = React.useState(false);
  const [amount, setAmount] = React.useState("500");
  const cents = Math.round(Number(amount) * 100);
  const add = useAction(addFundsAction, {
    success: (balance) => `Balance is now ${formatCurrency(balance)}`,
    successDescription: "Mock payment. No card was charged.",
    onSuccess: () => setOpen(false),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary" size="sm">
          <Plus /> Add funds
        </Button>
      </DialogTrigger>
      <DialogContent title="Add funds" description="Prepay to speed up checkout. Billing is in demo mode, so no card is charged.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add.execute({ amountCents: cents });
          }}
        >
          <div className="mb-4 grid grid-cols-4 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(String(p / 100))}
                className={cn(
                  "h-10 rounded-md border text-[13px] font-semibold transition",
                  cents === p ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-border-strong",
                )}
              >
                {formatCurrency(p, { whole: true })}
              </button>
            ))}
          </div>
          <Field label="Custom amount (USD)" htmlFor="funds" hint="Between $50 and $50,000">
            <Input
              id="funds"
              inputMode="decimal"
              icon={<span className="text-[13px] text-muted-foreground">$</span>}
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            />
          </Field>
          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={add.pending || !(cents >= 5000 && cents <= 5_000_000)}>
              {add.pending ? "Processing…" : `Add ${Number.isFinite(cents) ? formatCurrency(cents) : "$0"}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BillingToggles({ settings }: { settings: BillingSettings }) {
  const [state, setState] = React.useOptimistic(settings, (s, patch: Partial<BillingSettings>) => ({ ...s, ...patch }));
  const [, start] = React.useTransition();
  const save = useAction(updateBillingSettingsAction, { success: "Billing settings saved" });
  const toggle = (key: "lowBalanceAlerts" | "autoTopUp" | "invoiceAttachments", v: boolean) =>
    start(async () => {
      setState({ [key]: v });
      await save.execute({ [key]: v });
    });
  const rows = [
    { key: "lowBalanceAlerts" as const, icon: BellRing, title: "Low balance alerts", desc: "Email me when balance drops below $250" },
    { key: "autoTopUp" as const, icon: RefreshCw, title: "Auto top-up", desc: "Add $500 when balance drops below $100" },
    { key: "invoiceAttachments" as const, icon: FileText, title: "Invoice attachments", desc: "Attach PDF copy to emails" },
  ];
  return (
    <>
      {rows.map((r) => (
        <label key={r.key} className="flex w-full cursor-pointer items-center gap-3.5 rounded-lg border border-border bg-card px-4 py-3.5 shadow-card transition hover:border-border-strong">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card shadow-card">
            <r.icon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold">{r.title}</span>
            <span className="block truncate text-xs text-muted-foreground">{r.desc}</span>
          </span>
          <Switch aria-label={r.title} checked={state[r.key]} onCheckedChange={(v) => toggle(r.key, v)} />
        </label>
      ))}
    </>
  );
}
