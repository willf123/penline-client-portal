"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronRight, CircleDollarSign, FileText, Languages, Mail, MapPin, Percent, Tag, Timer, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/controls";
import { OrgLogo } from "@/components/ui/misc";
import { COUNTRIES, Flag } from "./flag";
import { cn } from "@/lib/utils";
import { createClientAction } from "@/lib/actions/admin";

type Settings = Record<string, boolean>;

const SETTINGS = [
  { id: "reminders", icon: Timer, title: "Send Payment Reminders", desc: "At customizable intervals" },
  { id: "lateFees", icon: CircleDollarSign, title: "Charge Late Fees", desc: "Percentage or flat-rate fees" },
  { id: "currency", icon: Languages, title: "Currency & Language", desc: "USD, English" },
  { id: "attachments", icon: FileText, title: "Invoice Attachments", desc: "Attach PDF copy to emails" },
  { id: "customRate", icon: Tag, title: "Custom Per-Word Rate", desc: "Override standard pricing" },
  { id: "discount", icon: Percent, title: "Volume Discount", desc: "10% off orders over 10,000 words" },
] as const;

export function NewClientForm({ companies }: { companies: { id: string; name: string; logoColor: string }[] }) {
  const router = useRouter();
  const [first, setFirst] = React.useState("");
  const [last, setLast] = React.useState("");
  const [company, setCompany] = React.useState<string>("");
  const [dial, setDial] = React.useState("US");
  const [country, setCountry] = React.useState("US");
  const [submitted, setSubmitted] = React.useState(false);
  const [settings, setSettings] = React.useState<Settings>({});
  const [saving, setSaving] = React.useState(false);

  const nameOk = (first.trim() && last.trim()) || company;

  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    if (!nameOk) return;
    const fd = new FormData(e.currentTarget);
    const s = (k: string) => String(fd.get(k) ?? "");
    setSaving(true);
    const res = await createClientAction({
      firstName: first,
      lastName: last,
      companyId: company,
      companyName: "",
      email: s("email"),
      phone: s("phone"),
      dial,
      address: s("address"),
      country,
      state: s("state"),
      postalCode: s("zip"),
      settings,
    });
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      toast.error(res.error);
      return;
    }
    toast.success(company ? "Client updated" : "Client created", { description: "They can now be invited to the portal." });
    router.push(`/admin/clients/${res.data}`);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card className="p-5 sm:p-6">
        <form onSubmit={onSubmit} noValidate>
          <h2 className="text-[17px] font-semibold tracking-tight">Welcome To The New Client Page</h2>
          <p className={cn("mt-1 text-[13px]", submitted && !nameOk ? "text-danger" : "text-muted-foreground")}>
            Enter First and Last Name or Company Name is Required To Save This Client.
          </p>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="First Name" htmlFor="first">
              <Input id="first" icon={<User />} value={first} onChange={(e) => setFirst(e.target.value)} placeholder="Shahid" autoComplete="given-name" />
            </Field>
            <Field label="Last Name" htmlFor="last">
              <Input id="last" icon={<User />} value={last} onChange={(e) => setLast(e.target.value)} placeholder="Miah" autoComplete="family-name" />
            </Field>

            <Field label="Add a Company Name" htmlFor="company" className="sm:col-span-2">
              <Select
                id="company"
                value={company}
                onValueChange={setCompany}
                placeholder="Select or create a company"
                options={companies.map((c) => ({ value: c.id, label: c.name, icon: <OrgLogo name={c.name} color={c.logoColor} size={20} /> }))}
              />
            </Field>

            <Field label="Email Address" htmlFor="email" error={errors.email}>
              <Input id="email" name="email" type="email" icon={<Mail />} placeholder="name@company.com" autoComplete="email" aria-invalid={!!errors.email} />
            </Field>
            <Field label="Mobile Number" htmlFor="phone" error={errors.phone}>
              <div className="flex">
                <div className="w-[76px] shrink-0">
                  <Select
                    aria-label="Country code"
                    value={dial}
                    onValueChange={setDial}
                    className="rounded-r-none border-r-0"
                    options={COUNTRIES.map((c) => ({ value: c.code, label: <Flag code={c.code} /> }))}
                  />
                </div>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  className="rounded-l-none"
                  placeholder={`${COUNTRIES.find((c) => c.code === dial)?.dial} (360) 972-3394`}
                  autoComplete="tel"
                />
              </div>
            </Field>

            <Field label="Address" optional htmlFor="address" className="sm:col-span-2">
              <Input id="address" name="address" icon={<MapPin />} placeholder="169 Rocky River Dr. Fresno, CA 93727" autoComplete="street-address" />
            </Field>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Field label="Country" htmlFor="country">
              <Select
                id="country"
                value={country}
                onValueChange={setCountry}
                options={COUNTRIES.map((c) => ({
                  value: c.code,
                  label: (
                    <span className="flex items-center gap-2">
                      <Flag code={c.code} />
                      {c.name}
                    </span>
                  ),
                }))}
              />
            </Field>
            <Field label="State / Province" htmlFor="state">
              <Input id="state" name="state" placeholder="Alaska" autoComplete="address-level1" />
            </Field>
            <Field label="Postal Code" htmlFor="zip" error={errors.postalCode}>
              <Input id="zip" name="zip" placeholder="99950" autoComplete="postal-code" aria-invalid={!!errors.postalCode} />
            </Field>
          </div>

          <div className="mt-7 flex gap-3">
            <Button type="submit" variant="primary" className="px-6" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
            <Button type="button" className="px-6" onClick={() => router.push("/admin/clients")}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>

      <aside>
        <Card className="p-5">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">Client Settings</h2>
          <div className="flex flex-col gap-3">
            {SETTINGS.map((s) => {
              const on = !!settings[s.id];
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSettings((x) => ({ ...x, [s.id]: !x[s.id] }))}
                  className="flex w-full items-center gap-3.5 rounded-lg border border-border bg-card px-4 py-3.5 text-left shadow-card transition hover:border-border-strong"
                >
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card shadow-card">
                    <s.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{s.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{s.desc}</span>
                  </span>
                  <span className={cn("text-[13px] font-semibold", on && "text-primary")}>{on ? "Yes" : "No"}</span>
                  <ChevronRight className="size-4" />
                </button>
              );
            })}
          </div>
        </Card>
      </aside>
    </div>
  );
}
