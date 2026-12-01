"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Check, Globe, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/controls";
import { AuthHeading } from "./auth-forms";
import { CONTENT_TYPES } from "@/lib/catalog";
import { CONTENT_ICONS } from "@/components/app/order-bits";
import { cn } from "@/lib/utils";
import { useAction } from "@/components/app/use-action";
import { createWorkspaceAction } from "@/lib/actions/client";

const STEPS = ["Workspace", "Content", "Team"];

export function Onboarding({ defaultCompany = "", isStaff = false }: { defaultCompany?: string; isStaff?: boolean }) {
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [company, setCompany] = React.useState(defaultCompany);
  const [website, setWebsite] = React.useState("");
  const [industry, setIndustry] = React.useState("agency");
  const [types, setTypes] = React.useState<string[]>(["blog_post", "seo_article"]);
  const [volume, setVolume] = React.useState("10-25k");
  const [invites, setInvites] = React.useState(["", ""]);

  const create = useAction(createWorkspaceAction, {
    success: (r) => (r.invited ? `Workspace ready. ${r.invited} invite${r.invited === 1 ? "" : "s"} sent.` : "Your workspace is ready"),
    onSuccess: () => {
      router.replace("/dashboard");
      router.refresh();
    },
  });
  const finish = () => create.execute({ name: company.trim(), website: website.trim(), industry, invites: invites.filter((x) => x.includes("@")) });

  return (
    <>
      <ol className="mb-8 flex items-center gap-2" aria-label="Onboarding progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col gap-2">
            <span className={cn("h-1 rounded-full", i < step ? "bg-foreground" : i === step ? "bg-primary" : "bg-muted")} />
            <span className={cn("text-xs", i <= step ? "font-medium" : "text-subtle-foreground")}>{s}</span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <AuthHeading title="Set up your workspace" description="This is where your team will order and review content." />
          <div className="flex flex-col gap-5">
            <Field label="Company Name" htmlFor="ob-company">
              <Input id="ob-company" icon={<Building2 />} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Wavespace" />
            </Field>
            <Field label="Website" htmlFor="ob-site" optional>
              <Input id="ob-site" icon={<Globe />} placeholder="wavespace.agency" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </Field>
            <Field label="Industry" htmlFor="ob-industry">
              <Select
                id="ob-industry"
                value={industry}
                onValueChange={setIndustry}
                options={["Agency", "SaaS", "E-commerce", "Healthcare", "Finance", "Other"].map((v) => ({ value: v.toLowerCase(), label: v }))}
              />
            </Field>
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <AuthHeading title="What do you need written?" description="Pick all that apply — we’ll tailor your dashboard." />
          <div className="grid grid-cols-2 gap-2">
            {CONTENT_TYPES.map((c) => {
              const on = types.includes(c.id);
              const Icon = CONTENT_ICONS[c.id];
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTypes((t) => (on ? t.filter((x) => x !== c.id) : [...t, c.id]))}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg border bg-card px-3 py-2.5 text-left text-[13px] font-medium shadow-card transition",
                    on ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-border-strong",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1 truncate">{c.label}</span>
                  {on && <Check className="size-3.5 text-primary" strokeWidth={3} />}
                </button>
              );
            })}
          </div>
          <Field label="Expected monthly volume" htmlFor="ob-volume" className="mt-6">
            <Select
              id="ob-volume"
              value={volume}
              onValueChange={setVolume}
              options={[
                { value: "<10k", label: "Under 10,000 words" },
                { value: "10-25k", label: "10,000 – 25,000 words" },
                { value: "25-50k", label: "25,000 – 50,000 words" },
                { value: "50k+", label: "50,000+ words" },
              ]}
            />
          </Field>
        </>
      )}

      {step === 2 && (
        <>
          <AuthHeading title="Invite your team" description="Teammates can place orders and review content. You can skip this." />
          <div className="flex flex-col gap-3">
            {invites.map((v, i) => (
              <Input
                key={i}
                type="email"
                icon={<Mail />}
                aria-label={`Teammate email ${i + 1}`}
                placeholder="teammate@company.com"
                value={v}
                onChange={(e) => setInvites((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
              />
            ))}
            <button type="button" onClick={() => setInvites((a) => [...a, ""])} className="self-start text-[13px] font-medium text-muted-foreground hover:text-foreground">
              + Add another
            </button>
          </div>
        </>
      )}

      <div className="mt-8 flex items-center gap-2">
        {step > 0 && (
          <Button type="button" size="lg" onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft /> Back
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button type="button" variant="primary" size="lg" className="flex-1" disabled={step === 0 && company.trim().length < 2} onClick={() => setStep((s) => s + 1)}>
            Continue <ArrowRight />
          </Button>
        ) : (
          <Button type="button" variant="primary" size="lg" className="flex-1" onClick={finish} disabled={create.pending}>
            {create.pending ? "Creating workspace…" : invites.some((x) => x.includes("@")) ? "Send invites & finish" : "Skip & finish"}
          </Button>
        )}
      </div>
      {isStaff && (
        <p className="mt-6 text-center text-[13px] text-muted-foreground">
          Staff only?{" "}
          <a href="/admin" className="font-medium text-foreground underline-offset-4 hover:underline">
            Skip to the admin area
          </a>
        </p>
      )}
    </>
  );
}
