"use client";

import * as React from "react";
import { Bell, ChevronRight, CircleDollarSign, FileText, Languages, MoreHorizontal, Percent, Plus, RotateCcw, ShieldCheck, Tag, Timer, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/controls";
import { OrgLogo } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogTrigger, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/overlay";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useAction } from "@/components/app/use-action";
import {
  addStaffAction,
  createInvoiceAction,
  loadSampleDataAction,
  removeSampleDataAction,
  setInvoiceStatusAction,
  updateAdminSettingsAction,
  updateClientSettingAction,
} from "@/lib/actions/admin";
import { CONTENT_TYPES } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { AdminSettings, ClientSettingKey, Invoice } from "@/lib/types";

/* ---------------- Yes/No setting row (reference style) ---------------- */

function ToggleRow({ icon, title, description, on, onToggle, disabled }: { icon: React.ReactNode; title: string; description: string; on: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onToggle}
      className="flex w-full items-center gap-3.5 rounded-lg border border-border bg-card px-4 py-3.5 text-left shadow-card transition hover:border-border-strong disabled:opacity-60"
    >
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card shadow-card [&_svg]:size-4">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{description}</span>
      </span>
      <span className={cn("text-[13px] font-semibold", on && "text-primary")}>{on ? "Yes" : "No"}</span>
      <ChevronRight className="size-4" />
    </button>
  );
}

const CLIENT_SETTINGS: { key: ClientSettingKey; icon: React.ReactNode; title: string; desc: string }[] = [
  { key: "reminders", icon: <Timer />, title: "Send Payment Reminders", desc: "At customizable intervals" },
  { key: "lateFees", icon: <CircleDollarSign />, title: "Charge Late Fees", desc: "Percentage or flat-rate fees" },
  { key: "currency", icon: <Languages />, title: "Currency & Language", desc: "USD, English" },
  { key: "attachments", icon: <FileText />, title: "Invoice Attachments", desc: "Attach PDF copy to emails" },
  { key: "customRate", icon: <Tag />, title: "Custom Per-Word Rate", desc: "Override standard pricing" },
  { key: "discount", icon: <Percent />, title: "Volume Discount", desc: "10% off orders over 10,000 words" },
];

export function ClientSettingsPanel({ orgId, settings }: { orgId: string; settings: Partial<Record<ClientSettingKey, boolean>> }) {
  const [state, setOptimistic] = React.useOptimistic(settings, (s, p: { key: ClientSettingKey; value: boolean }) => ({ ...s, [p.key]: p.value }));
  const [, start] = React.useTransition();
  const save = useAction(updateClientSettingAction, { success: "Client setting saved" });
  return (
    <div className="flex flex-col gap-3">
      {CLIENT_SETTINGS.map((s) => (
        <ToggleRow
          key={s.key}
          icon={s.icon}
          title={s.title}
          description={s.desc}
          on={!!state[s.key]}
          onToggle={() =>
            start(async () => {
              const value = !state[s.key];
              setOptimistic({ key: s.key, value });
              await save.execute(orgId, s.key, value);
            })
          }
        />
      ))}
    </div>
  );
}

/* ---------------- Admin settings ---------------- */

export function AdminSettingsPanel({ settings }: { settings: AdminSettings }) {
  const [state, setOptimistic] = React.useOptimistic(settings, (s, p: Partial<AdminSettings>) => ({ ...s, ...p }));
  const [, start] = React.useTransition();
  const save = useAction(updateAdminSettingsAction, { success: "Setting saved" });
  const rows: { key: keyof AdminSettings; icon: React.ReactNode; title: string; desc: string }[] = [
    { key: "autoAssign", icon: <Users />, title: "Auto-assign writers", desc: "Match by specialty and capacity" },
    { key: "overdueAlerts", icon: <Bell />, title: "Overdue alerts", desc: "Notify admins 24h before due" },
    { key: "staff2fa", icon: <ShieldCheck />, title: "Staff 2FA required", desc: "Enforce for all staff accounts" },
  ];
  return (
    <div className="flex flex-col gap-3">
      {rows.map((r) => (
        <ToggleRow
          key={r.key}
          icon={r.icon}
          title={r.title}
          description={r.desc}
          on={state[r.key]}
          onToggle={() =>
            start(async () => {
              const v = !state[r.key];
              setOptimistic({ [r.key]: v });
              await save.execute({ [r.key]: v });
            })
          }
        />
      ))}
    </div>
  );
}

export function SampleDataButtons() {
  const [open, setOpen] = React.useState(false);
  const load = useAction(loadSampleDataAction, {
    success: (r) => (r.created ? "Sample data loaded" : "Sample data is already loaded"),
  });
  const remove = useAction(removeSampleDataAction, { success: "Sample data removed", onSuccess: () => setOpen(false) });
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => load.execute()} disabled={load.pending}>
        <Plus /> {load.pending ? "Loading…" : "Load sample data"}
      </Button>
      <Button onClick={() => setOpen(true)}>
        <RotateCcw /> Remove sample data
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Remove all sample data?"
        description="Deletes the sample clients, writers, orders, brand profiles and invoices. Your real data isn't touched."
        confirmLabel="Remove"
        destructive
        pending={remove.pending}
        onConfirm={() => remove.execute()}
      />
    </div>
  );
}

/* ---------------- Writers ---------------- */

export function AddStaffDialog() {
  const [open, setOpen] = React.useState(false);
  const [role, setRole] = React.useState("writer");
  const [specs, setSpecs] = React.useState<string[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const add = useAction(addStaffAction, {
    success: "Team member added",
    onSuccess: () => {
      setOpen(false);
      setSpecs([]);
      setErrors({});
    },
    onError: (r) => setErrors(r.fieldErrors ?? {}),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary">
          <UserPlus /> Add writer
        </Button>
      </DialogTrigger>
      <DialogContent title="Add a writer or editor" description="They'll appear in assignment menus right away.">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            add.execute({ name: String(fd.get("name") ?? ""), email: String(fd.get("email") ?? ""), role, specialties: specs, capacityWords: Number(fd.get("capacity") ?? 0) });
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="st-name" error={errors.name}>
              <Input id="st-name" name="name" maxLength={80} aria-invalid={!!errors.name} />
            </Field>
            <Field label="Email" htmlFor="st-email" error={errors.email}>
              <Input id="st-email" name="email" type="email" aria-invalid={!!errors.email} />
            </Field>
            <Field label="Role" htmlFor="st-role">
              <Select
                id="st-role"
                value={role}
                onValueChange={setRole}
                options={[
                  { value: "writer", label: "Writer" },
                  { value: "editor", label: "Editor" },
                  { value: "admin", label: "Admin" },
                ]}
              />
            </Field>
            <Field label="Capacity (words / week)" htmlFor="st-cap" error={errors.capacityWords}>
              <Input id="st-cap" name="capacity" type="number" inputMode="numeric" defaultValue={10000} min={1000} step={500} />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-medium text-foreground/80">Specialties</legend>
            <div className="flex flex-wrap gap-1.5">
              {CONTENT_TYPES.map((c) => {
                const on = specs.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSpecs((s) => (on ? s.filter((x) => x !== c.id) : [...s, c.id]))}
                    className={cn("h-7 rounded-md border px-2.5 text-xs font-medium transition", on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-border-strong")}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
            {errors.specialties && <p className="mt-2 text-xs text-danger">{errors.specialties}</p>}
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={add.pending}>
              {add.pending ? "Adding…" : "Add"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Invoices ---------------- */

export function NewInvoiceDialog({ orgs }: { orgs: { id: string; name: string; logoColor: string }[] }) {
  const [open, setOpen] = React.useState(false);
  const [orgId, setOrgId] = React.useState(orgs[0]?.id ?? "");
  const [amount, setAmount] = React.useState("");
  const [due, setDue] = React.useState("14");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const create = useAction(createInvoiceAction, {
    success: "Invoice issued",
    onSuccess: () => {
      setOpen(false);
      setAmount("");
      setErrors({});
    },
    onError: (r) => setErrors(r.fieldErrors ?? {}),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary">
          <Plus /> New invoice
        </Button>
      </DialogTrigger>
      <DialogContent title="New invoice" description="Mock billing: the client sees it immediately on their Billing page.">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            create.execute({ orgId, amountCents: Math.round(Number(amount) * 100), dueInDays: Number(due) });
          }}
        >
          <Field label="Client" htmlFor="inv-org">
            <Select id="inv-org" value={orgId} onValueChange={setOrgId} options={orgs.map((o) => ({ value: o.id, label: o.name, icon: <OrgLogo name={o.name} color={o.logoColor} size={18} /> }))} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount (USD)" htmlFor="inv-amount" error={errors.amountCents}>
              <Input id="inv-amount" inputMode="decimal" icon={<span className="text-[13px] text-muted-foreground">$</span>} value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} aria-invalid={!!errors.amountCents} />
            </Field>
            <Field label="Due in" htmlFor="inv-due">
              <Select
                id="inv-due"
                value={due}
                onValueChange={setDue}
                options={[
                  { value: "0", label: "On receipt" },
                  { value: "7", label: "7 days" },
                  { value: "14", label: "14 days" },
                  { value: "30", label: "30 days" },
                ]}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={create.pending || !amount}>
              {create.pending ? "Issuing…" : "Issue invoice"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function InvoiceMenu({ id, number, status }: { id: string; number: string; status: Invoice["status"] }) {
  const set = useAction(setInvoiceStatusAction, { success: `${number} updated` });
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Manage ${number}`} disabled={set.pending}>
          <MoreHorizontal />
        </Button>
      </MenuTrigger>
      <MenuContent>
        <MenuItem asChild>
          <a href={`/api/invoices/${id}?scope=admin`} target="_blank" rel="noopener">
            <FileText /> View / print
          </a>
        </MenuItem>
        <MenuSeparator />
        {(["paid", "open", "overdue", "void"] as const).map((s) => (
          <MenuItem key={s} disabled={s === status} onSelect={() => set.execute(id, s)} destructive={s === "void"}>
            Mark as <span className="capitalize">{s}</span>
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
