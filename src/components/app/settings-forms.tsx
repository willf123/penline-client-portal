"use client";

import * as React from "react";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import { Building2, Globe, Laptop, Mail, MapPin, Monitor, Moon, Phone, Smartphone, Sun, User } from "lucide-react";
import { Card, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Select, Switch } from "@/components/ui/controls";
import { Avatar, Badge } from "@/components/ui/misc";
import { ConfirmDialog } from "./confirm-dialog";
import { useAction } from "./use-action";
import {
  changePasswordAction,
  updateNotificationPrefsAction,
  updateProfileAction,
  updateWorkspaceAction,
} from "@/lib/actions/client";
import type { ActionResult } from "@/lib/actions/run";
import type { NotificationPrefs, ProfileSettings, WorkspaceSettings } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Form card: collects named fields, calls the action, shows field errors. */
function ActionFormCard<R>({
  title,
  description,
  action,
  success = "Changes saved",
  collect,
  children,
  errors,
  setErrors,
  resetOnSuccess,
}: {
  title: string;
  description: string;
  action: (input: unknown) => Promise<ActionResult<R>>;
  success?: string;
  collect: (fd: FormData) => unknown;
  children: React.ReactNode;
  errors: Record<string, string>;
  setErrors: (e: Record<string, string>) => void;
  resetOnSuccess?: boolean;
}) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const { execute, pending } = useAction(action, {
    success,
    onSuccess: () => {
      setErrors({});
      if (resetOnSuccess) formRef.current?.reset();
    },
    onError: (r) => setErrors(r.fieldErrors ?? {}),
  });
  return (
    <Card>
      <form
        ref={formRef}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          execute(collect(new FormData(e.currentTarget)));
        }}
        aria-describedby={Object.keys(errors).length ? "form-errors" : undefined}
      >
        <div className="p-5 sm:p-6">
          <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
        <CardFooter className="justify-start px-5 sm:px-6">
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
          <Button type="reset" onClick={() => setErrors({})} disabled={pending}>
            Cancel
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");

/* ---------------- Profile ---------------- */

export function ProfileForm({ user, profile }: { user: { name: string; email: string; avatarColor: string }; profile: ProfileSettings }) {
  const [first, ...rest] = user.name.split(" ");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [tz, setTz] = React.useState(profile.timezone);
  return (
    <ActionFormCard
      title="Your profile"
      description="This is how writers and teammates see you."
      action={updateProfileAction}
      errors={errors}
      setErrors={setErrors}
      collect={(fd) => ({ firstName: str(fd, "firstName"), lastName: str(fd, "lastName"), email: str(fd, "email"), phone: str(fd, "phone"), timezone: tz })}
    >
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={user.name} color={user.avatarColor} size={56} />
        <p className="text-xs text-muted-foreground">Photo upload arrives with Supabase Storage.</p>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="First Name" htmlFor="firstName" error={errors.firstName}>
          <Input id="firstName" name="firstName" icon={<User />} defaultValue={first} autoComplete="given-name" aria-invalid={!!errors.firstName} maxLength={60} />
        </Field>
        <Field label="Last Name" htmlFor="lastName" error={errors.lastName}>
          <Input id="lastName" name="lastName" icon={<User />} defaultValue={rest.join(" ")} autoComplete="family-name" maxLength={60} />
        </Field>
        <Field label="Email Address" htmlFor="email" error={errors.email} hint="We'll email a confirmation link to the new address before it changes.">
          <Input id="email" name="email" type="email" icon={<Mail />} defaultValue={user.email} autoComplete="email" aria-invalid={!!errors.email} />
        </Field>
        <Field label="Mobile Number" htmlFor="phone" optional error={errors.phone}>
          <Input id="phone" name="phone" type="tel" icon={<Phone />} defaultValue={profile.phone} placeholder="+1 (555) 000-0000" autoComplete="tel" aria-invalid={!!errors.phone} />
        </Field>
        <Field label="Timezone" htmlFor="tz" className="sm:col-span-2">
          <Select
            id="tz"
            icon={<Globe />}
            value={tz}
            onValueChange={setTz}
            options={[
              { value: "America/Los_Angeles", label: "Pacific Time (US & Canada)" },
              { value: "America/Denver", label: "Mountain Time (US & Canada)" },
              { value: "America/Chicago", label: "Central Time (US & Canada)" },
              { value: "America/New_York", label: "Eastern Time (US & Canada)" },
              { value: "Europe/London", label: "London" },
              { value: "Europe/Berlin", label: "Berlin" },
              { value: "Asia/Singapore", label: "Singapore" },
              { value: "Australia/Sydney", label: "Sydney" },
            ]}
          />
        </Field>
      </div>
    </ActionFormCard>
  );
}

/* ---------------- Workspace ---------------- */

export function WorkspaceForm({ orgName, workspace }: { orgName: string; workspace: WorkspaceSettings }) {
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [industry, setIndustry] = React.useState(workspace.industry);
  return (
    <ActionFormCard
      title="Workspace"
      description="Company details used on invoices and shared with your writers."
      action={updateWorkspaceAction}
      errors={errors}
      setErrors={setErrors}
      collect={(fd) => ({ name: str(fd, "company"), website: str(fd, "website"), industry, address: str(fd, "address"), instructions: str(fd, "instructions") })}
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Company Name" htmlFor="company" className="sm:col-span-2" error={errors.name}>
          <Input id="company" name="company" icon={<Building2 />} defaultValue={orgName} aria-invalid={!!errors.name} maxLength={80} />
        </Field>
        <Field label="Website" htmlFor="website" error={errors.website}>
          <Input id="website" name="website" icon={<Globe />} defaultValue={workspace.website} maxLength={200} />
        </Field>
        <Field label="Industry" htmlFor="industry">
          <Select
            id="industry"
            value={industry}
            onValueChange={setIndustry}
            options={["Agency", "SaaS", "E-commerce", "Healthcare", "Finance", "Other"].map((v) => ({ value: v.toLowerCase(), label: v }))}
          />
        </Field>
        <Field label="Address" htmlFor="address" optional className="sm:col-span-2" error={errors.address}>
          <Input id="address" name="address" icon={<MapPin />} defaultValue={workspace.address} maxLength={200} />
        </Field>
        <Field label="Default instructions for writers" htmlFor="instructions" optional className="sm:col-span-2" hint="Added to every brief automatically." error={errors.instructions}>
          <Textarea id="instructions" name="instructions" rows={4} defaultValue={workspace.instructions} maxLength={2000} placeholder="e.g. Always use American English. Link to our product pages where relevant." />
        </Field>
      </div>
    </ActionFormCard>
  );
}

/* ---------------- Notifications ---------------- */

const events = [
  ["delivery", "Order delivered", "When a piece is ready for your review"],
  ["comment", "New message", "When your writer or editor comments"],
  ["status", "Status changes", "Writing started, moved to editing, etc."],
  ["billing", "Invoices & billing", "New invoices, low balance, payment issues"],
  ["product", "Product updates", "New features and tips (monthly)"],
] as const;

export function NotificationsForm({ prefs }: { prefs: NotificationPrefs }) {
  const [state, setState] = React.useState(prefs);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const set = (k: string, ch: "email" | "inApp", v: boolean) => setState((s) => ({ ...s, [k]: { ...(s[k] ?? { email: false, inApp: false }), [ch]: v } }));
  return (
    <ActionFormCard
      title="Notifications"
      description="Choose how we keep you in the loop."
      action={updateNotificationPrefsAction}
      success="Notification preferences saved"
      errors={errors}
      setErrors={setErrors}
      collect={() => state}
    >
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="grid grid-cols-[1fr_64px_64px] items-center gap-2 border-b border-border bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground">
          <span>Event</span>
          <span className="text-center">Email</span>
          <span className="text-center">In-app</span>
        </div>
        {events.map(([key, title, desc]) => (
          <div key={key} className="grid grid-cols-[1fr_64px_64px] items-center gap-2 border-b border-border px-4 py-3.5 last:border-0">
            <span>
              <span className="block text-[13px] font-semibold">{title}</span>
              <span className="block text-xs text-muted-foreground">{desc}</span>
            </span>
            <span className="flex justify-center">
              <Switch aria-label={`${title} email`} checked={!!state[key]?.email} onCheckedChange={(v) => set(key, "email", v)} />
            </span>
            <span className="flex justify-center">
              <Switch aria-label={`${title} in-app`} checked={!!state[key]?.inApp} onCheckedChange={(v) => set(key, "inApp", v)} />
            </span>
          </div>
        ))}
      </div>
    </ActionFormCard>
  );
}

/* ---------------- Appearance ---------------- */

export function AppearanceForm() {
  const { theme, setTheme } = useTheme();
  // true on the client, false during SSR — avoids a theme hydration mismatch
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const options = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ];
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-[17px] font-semibold tracking-tight">Appearance</h2>
      <p className="mt-1 text-[13px] text-muted-foreground">Choose how the dashboard looks on this device. Changes apply instantly.</p>
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
        {options.map((o) => {
          const selected = mounted && theme === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setTheme(o.id)}
              className={cn(
                "overflow-hidden rounded-lg border bg-card text-left shadow-card transition",
                selected ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-border-strong",
              )}
            >
              <span
                className={cn(
                  "flex h-24 gap-1.5 p-2.5",
                  o.id === "light" && "bg-[#f5f5f6]",
                  o.id === "dark" && "bg-[#111113]",
                  o.id === "system" && "bg-[linear-gradient(90deg,#f5f5f6_50%,#111113_50%)]",
                )}
              >
                <span className="w-4 rounded bg-black" />
                <span className="flex flex-1 flex-col gap-1.5">
                  <span className={cn("h-3 w-1/2 rounded", o.id === "dark" ? "bg-white/20" : "bg-black/15")} />
                  <span className={cn("flex-1 rounded border", o.id === "dark" ? "border-white/10 bg-white/5" : "border-black/10 bg-white")} />
                </span>
              </span>
              <span className="flex items-center gap-2 px-3 py-2.5 text-[13px] font-medium">
                <o.icon className="size-4" /> {o.label}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/* ---------------- Security ---------------- */

export function SecurityPanel() {
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [sessions, setSessions] = React.useState([
    { id: "s1", icon: Laptop, name: "Chrome on Windows", meta: "Fresno, US · Current session", current: true },
    { id: "s2", icon: Smartphone, name: "Safari on iPhone", meta: "Fresno, US · 2 days ago", current: false },
  ]);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  return (
    <div className="flex flex-col gap-6">
      <ActionFormCard
        title="Password"
        description="Use at least 12 characters with a mix of letters and numbers."
        action={changePasswordAction}
        success="Password updated"
        errors={errors}
        setErrors={setErrors}
        resetOnSuccess
        collect={(fd) => ({ current: str(fd, "current"), next: str(fd, "next"), confirm: str(fd, "confirm") })}
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Current password" htmlFor="cur" className="sm:col-span-2" error={errors.current}>
            <Input id="cur" name="current" type="password" autoComplete="current-password" aria-invalid={!!errors.current} />
          </Field>
          <Field label="New password" htmlFor="new" error={errors.next}>
            <Input id="new" name="next" type="password" autoComplete="new-password" aria-invalid={!!errors.next} />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm" error={errors.confirm}>
            <Input id="confirm" name="confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} />
          </Field>
        </div>
      </ActionFormCard>
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight">Two-factor authentication</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">Add a second step at sign-in with an authenticator app.</p>
          </div>
          <Badge tone="neutral">Available with Supabase Auth</Badge>
        </div>
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="text-[17px] font-semibold tracking-tight">Active sessions</h2>
        <ul className="mt-4 flex flex-col gap-3">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center gap-3.5 rounded-lg border border-border px-4 py-3">
              <s.icon className="size-5 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold">{s.name}</span>
                <span className="block text-xs text-muted-foreground">{s.meta}</span>
              </span>
              {s.current ? (
                <Badge tone="success">This device</Badge>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    setSessions((all) => all.filter((x) => x.id !== s.id));
                    toast.success("Session revoked");
                  }}
                >
                  Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="border-danger/30 p-5 sm:p-6">
        <h2 className="text-[17px] font-semibold tracking-tight text-danger">Danger zone</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">Permanently delete your account and all associated data. This cannot be undone.</p>
        <Button variant="danger" className="mt-4" onClick={() => setConfirmDelete(true)}>
          Delete account
        </Button>
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Delete your account?"
          description="Account deletion is enabled once Supabase Auth is connected (Phase 3). Nothing has been deleted."
          confirmLabel="Understood"
          onConfirm={() => undefined}
        />
      </Card>
    </div>
  );
}
