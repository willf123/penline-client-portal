"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CalendarClock,
  Gauge,
  Hash,
  Link2,
  Palette,
  Sparkles,
  Tag,
  Timer,
  Type,
  Users,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Checkbox, RadioCard, RadioGroup, Select, Slider } from "@/components/ui/controls";
import { CONTENT_ICONS } from "./order-bits";
import { ADD_ONS, CONTENT_TYPES, TIERS, TONES, TURNAROUNDS, contentType } from "@/lib/catalog";
import { estimateDueDate, quote, type RateTable } from "@/lib/pricing";
import { orderSchema, orderSteps, type OrderInput } from "@/lib/validation/order";
import { createOrderAction } from "@/lib/actions/client";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import type { AddOnId, BrandProfile, ContentTypeId, Turnaround } from "@/lib/types";

const DRAFT_KEY = "penline:new-order-draft";
/** Event-handler clock (kept out of render scope for the React Compiler purity rule). */
const clock = () => Date.now();

export function NewOrderForm({
  brandProfiles,
  initialTurnaround,
  rates,
}: {
  brandProfiles: BrandProfile[];
  initialTurnaround?: Turnaround;
  rates: RateTable;
}) {
  const rateOf = (id: ContentTypeId) => rates[id] ?? contentType(id).rateCents;
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const defaultBrand = brandProfiles.find((b) => b.isDefault)?.id;

  const form = useForm<OrderInput>({
    resolver: zodResolver(orderSchema),
    mode: "onTouched",
    defaultValues: {
      contentType: "blog_post",
      title: "",
      keywords: [],
      wordCount: 1200,
      quantity: 1,
      tone: "Professional",
      audience: "",
      brandProfileId: defaultBrand,
      brief: "",
      references: "",
      turnaround: initialTurnaround ?? "standard",
      tier: "standard",
      addOns: [],
      priority: "normal",
      acceptTerms: false as unknown as true,
    },
  });
  const { control, register, handleSubmit, trigger, setValue, setError, formState, reset } = form;
  const values = useWatch({ control }) as OrderInput;

  // Restore + autosave draft
  const restored = React.useRef(false);
  React.useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as Partial<OrderInput>;
        reset({ ...form.getValues(), ...draft, acceptTerms: false as unknown as true, ...(initialTurnaround ? { turnaround: initialTurnaround } : {}) });
        toast("Draft restored", { description: "We picked up where you left off." });
      }
    } catch {}
  }, [reset, form, initialTurnaround]);

  React.useEffect(() => {
    const t = setTimeout(() => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { acceptTerms, ...rest } = values;
      if (rest.title || rest.brief) localStorage.setItem(DRAFT_KEY, JSON.stringify(rest));
    }, 400);
    return () => clearTimeout(t);
  }, [values]);

  const q = quote({
    contentType: values.contentType,
    wordCount: values.wordCount || 0,
    quantity: values.quantity || 1,
    turnaround: values.turnaround,
    tier: values.tier,
    addOns: values.addOns ?? [],
  }, rates);
  const due = estimateDueDate(values.turnaround);
  const type = contentType(values.contentType);

  // Guards against a double-click on "Continue" landing on "Place order" (same position).
  const reviewShownAt = React.useRef(0);
  const next = async () => {
    const ok = await trigger(orderSteps[step].fields as unknown as (keyof OrderInput)[], { shouldFocus: true });
    if (ok) {
      const to = Math.min(step + 1, orderSteps.length - 1);
      if (to === orderSteps.length - 1) reviewShownAt.current = clock();
      setStep(to);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const lastStep = step === orderSteps.length - 1;
  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Enter on an earlier step advances instead of submitting the whole order.
    if (!lastStep) return void next();
    if (clock() - reviewShownAt.current < 500) return;
    void onSubmit(e);
  };
  const back = () => setStep((s) => Math.max(0, s - 1));

  const onSubmit = handleSubmit(async (v) => {
    const res = await createOrderAction(v);
    if (!res.ok) {
      for (const [field, message] of Object.entries(res.fieldErrors ?? {})) setError(field as keyof OrderInput, { message });
      const firstBad = orderSteps.findIndex((s) => (s.fields as readonly string[]).some((f) => res.fieldErrors?.[f]));
      if (firstBad >= 0) setStep(firstBad);
      toast.error(res.error);
      return;
    }
    localStorage.removeItem(DRAFT_KEY);
    toast.success(`Order #${res.data.number} placed`, { description: `We'll assign a writer within 2 business hours. Est. delivery ${format(due, "MMM d")}.` });
    router.push(`/orders/${res.data.id}`);
  });

  const err = formState.errors;

  return (
    <form onSubmit={onFormSubmit} noValidate className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card className="min-w-0 p-5 sm:p-6">
        {/* Stepper */}
        <ol className="mb-7 flex items-center gap-2" aria-label="Steps">
          {orderSteps.map((s, i) => (
            <li key={s.id} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => i < step && setStep(i)}
                disabled={i > step}
                aria-current={i === step ? "step" : undefined}
                className="flex items-center gap-2 disabled:cursor-default"
              >
                <span
                  className={cn(
                    "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition",
                    i < step && "bg-foreground text-background",
                    i === step && "bg-primary text-primary-foreground",
                    i > step && "border border-border-strong text-muted-foreground",
                  )}
                >
                  {i < step ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn("hidden text-[13px] sm:inline", i === step ? "font-semibold" : "text-muted-foreground")}>{s.label}</span>
              </button>
              {i < orderSteps.length - 1 && <span className={cn("h-px flex-1", i < step ? "bg-foreground" : "bg-border")} />}
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section aria-labelledby="s0">
            <StepHeading id="s0" title="What do you need written?" description="Pick a format. You can fine-tune length and options next." />
            <Controller
              control={control}
              name="contentType"
              render={({ field }) => (
                <RadioGroup
                  value={field.value}
                  onValueChange={(v) => {
                    field.onChange(v);
                    const t = contentType(v as OrderInput["contentType"]);
                    setValue("wordCount", t.defaultWords);
                  }}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                  aria-label="Content type"
                >
                  {CONTENT_TYPES.map((c) => {
                    const Icon = CONTENT_ICONS[c.id];
                    return (
                      <RadioCard
                        key={c.id}
                        value={c.id}
                        icon={
                          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card shadow-card">
                            <Icon className="size-4" />
                          </span>
                        }
                        title={c.label}
                        description={c.description}
                        aside={<span className="text-xs font-medium text-muted-foreground">${(rateOf(c.id) / 100).toFixed(2)}/word</span>}
                      />
                    );
                  })}
                </RadioGroup>
              )}
            />
          </section>
        )}

        {step === 1 && (
          <section aria-labelledby="s1" className="flex flex-col gap-5">
            <StepHeading id="s1" title="Tell us about the piece" description="The more context you share, the closer the first draft lands." />
            <Field label="Working title" htmlFor="title" error={err.title?.message}>
              <Input id="title" icon={<Type />} placeholder="e.g. The 2027 Guide to Remote Team Rituals" aria-invalid={!!err.title} {...register("title")} />
            </Field>

            <Controller
              control={control}
              name="keywords"
              render={({ field }) => (
                <Field label="Target keywords" optional htmlFor="keywords" hint="Press Enter or comma to add. Up to 10." error={err.keywords?.message}>
                  <TagInput id="keywords" value={field.value} onChange={field.onChange} />
                </Field>
              )}
            />

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_160px]">
              <Controller
                control={control}
                name="wordCount"
                render={({ field }) => (
                  <Field label="Word count per piece" htmlFor="wordCount" error={err.wordCount?.message}>
                    <div className="flex items-center gap-4">
                      <Slider
                        min={type.minWords}
                        max={type.maxWords}
                        step={type.maxWords > 2000 ? 100 : 10}
                        value={[field.value]}
                        onValueChange={([v]) => field.onChange(v)}
                        aria-label="Word count"
                      />
                      <Input
                        id="wordCount"
                        type="number"
                        inputMode="numeric"
                        className="w-24 tabular-nums"
                        value={field.value}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        onBlur={field.onBlur}
                        aria-invalid={!!err.wordCount}
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {type.presets.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => field.onChange(p)}
                          className={cn(
                            "h-7 rounded-md border px-2.5 text-xs font-medium transition",
                            field.value === p ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-border-strong",
                          )}
                        >
                          {formatNumber(p)}
                        </button>
                      ))}
                    </div>
                  </Field>
                )}
              />
              <Field label="Quantity" htmlFor="quantity" error={err.quantity?.message} hint="Pieces of this kind">
                <Input id="quantity" type="number" inputMode="numeric" min={1} icon={<Hash />} aria-invalid={!!err.quantity} {...register("quantity", { valueAsNumber: true })} />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Controller
                control={control}
                name="tone"
                render={({ field }) => (
                  <Field label="Tone of voice" htmlFor="tone">
                    <Select id="tone" icon={<Sparkles />} value={field.value} onValueChange={field.onChange} options={TONES.map((t) => ({ value: t, label: t }))} />
                  </Field>
                )}
              />
              <Controller
                control={control}
                name="brandProfileId"
                render={({ field }) => (
                  <Field label="Brand voice profile" htmlFor="brand">
                    <Select
                      id="brand"
                      icon={<Palette />}
                      value={field.value}
                      onValueChange={field.onChange}
                      placeholder="None"
                      options={brandProfiles.map((b) => ({ value: b.id, label: b.name }))}
                    />
                  </Field>
                )}
              />
            </div>

            <Field label="Target audience" optional htmlFor="audience">
              <Input id="audience" icon={<Users />} placeholder="e.g. Marketing leads at 50–200 person SaaS companies" {...register("audience")} />
            </Field>

            <Field label="Brief" htmlFor="brief" error={err.brief?.message} hint="Goal, key points, call-to-action, anything to avoid.">
              <Textarea id="brief" rows={6} aria-invalid={!!err.brief} placeholder="What should this piece achieve? What must it cover?" {...register("brief")} />
            </Field>

            <Field label="Reference links" optional htmlFor="references" hint="One per line — examples you love, competitor pages, sources.">
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3 top-3 size-4 text-foreground/70" />
                <Textarea id="references" rows={3} className="pl-9" placeholder="https://" {...register("references")} />
              </div>
            </Field>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="s2" className="flex flex-col gap-7">
            <StepHeading id="s2" title="Choose your options" description="Speed, expertise and extras. Prices update live." />
            <Controller
              control={control}
              name="turnaround"
              render={({ field }) => (
                <fieldset>
                  <legend className="mb-3 text-xs font-medium text-foreground/80">Turnaround</legend>
                  <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(Object.keys(TURNAROUNDS) as Turnaround[]).map((k) => (
                      <RadioCard
                        key={k}
                        value={k}
                        title={TURNAROUNDS[k].label}
                        description={TURNAROUNDS[k].hint}
                        aside={TURNAROUNDS[k].multiplier === 1 ? <span className="text-xs text-muted-foreground">Included</span> : <span className="text-xs text-muted-foreground">+{Math.round((TURNAROUNDS[k].multiplier - 1) * 100)}%</span>}
                      />
                    ))}
                  </RadioGroup>
                </fieldset>
              )}
            />
            <Controller
              control={control}
              name="tier"
              render={({ field }) => (
                <fieldset>
                  <legend className="mb-3 text-xs font-medium text-foreground/80">Writer tier</legend>
                  <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(Object.keys(TIERS) as Array<keyof typeof TIERS>).map((k) => (
                      <RadioCard
                        key={k}
                        value={k}
                        title={TIERS[k].label}
                        description={TIERS[k].hint}
                        aside={TIERS[k].multiplier === 1 ? <span className="text-xs text-muted-foreground">Included</span> : <span className="text-xs text-muted-foreground">+{Math.round((TIERS[k].multiplier - 1) * 100)}%</span>}
                      />
                    ))}
                  </RadioGroup>
                </fieldset>
              )}
            />
            <Controller
              control={control}
              name="addOns"
              render={({ field }) => (
                <fieldset>
                  <legend className="mb-3 text-xs font-medium text-foreground/80">Add-ons</legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(Object.keys(ADD_ONS) as AddOnId[]).map((id) => {
                      const a = ADD_ONS[id];
                      const checked = field.value.includes(id);
                      return (
                        <label
                          key={id}
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-4 shadow-card transition hover:border-border-strong",
                            checked && "border-foreground ring-1 ring-foreground",
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(c) => field.onChange(c ? [...field.value, id] : field.value.filter((x) => x !== id))}
                            className="mt-0.5"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-semibold">{a.label}</span>
                            <span className="block text-xs text-muted-foreground">{a.hint}</span>
                          </span>
                          <span className="text-xs font-medium text-muted-foreground">
                            {a.perWordCents ? `+$${(a.perWordCents / 100).toFixed(2)}/word` : `${formatCurrency(a.flatCents ?? 0, { whole: true })}/piece`}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}
            />
            <Controller
              control={control}
              name="priority"
              render={({ field }) => (
                <Field label="Priority" htmlFor="priority" className="max-w-xs">
                  <Select
                    id="priority"
                    value={field.value}
                    onValueChange={field.onChange}
                    options={[
                      { value: "low", label: "Low" },
                      { value: "normal", label: "Normal" },
                      { value: "high", label: "High" },
                    ]}
                  />
                </Field>
              )}
            />
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="s3" className="flex flex-col gap-6">
            <StepHeading id="s3" title="Review & place order" description="Double-check the details. You can message your writer any time after ordering." />
            <dl className="divide-y divide-border rounded-lg border border-border">
              {[
                ["Content type", type.label],
                ["Title", values.title],
                ["Length", `${formatNumber(values.wordCount)} words${values.quantity > 1 ? ` × ${values.quantity}` : ""}`],
                ["Tone", values.tone],
                ["Brand profile", brandProfiles.find((b) => b.id === values.brandProfileId)?.name ?? "None"],
                ["Keywords", values.keywords.length ? values.keywords.join(", ") : "—"],
                ["Turnaround", `${TURNAROUNDS[values.turnaround].label} · ${TURNAROUNDS[values.turnaround].hint}`],
                ["Writer tier", TIERS[values.tier].label],
                ["Add-ons", values.addOns.length ? values.addOns.map((a) => ADD_ONS[a].label).join(", ") : "None"],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[140px_1fr] gap-4 px-4 py-3 text-[13px]">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 break-words font-medium">{v}</dd>
                </div>
              ))}
              <div className="px-4 py-3 text-[13px]">
                <dt className="text-muted-foreground">Brief</dt>
                <dd className="mt-1 whitespace-pre-line leading-relaxed">{values.brief}</dd>
              </div>
            </dl>
            <Controller
              control={control}
              name="acceptTerms"
              render={({ field }) => (
                <div>
                  <label className="flex items-start gap-3 text-[13px]">
                    <Checkbox checked={!!field.value} onCheckedChange={(c) => field.onChange(c === true)} className="mt-0.5" aria-invalid={!!err.acceptTerms} />
                    <span>
                      I agree to the <a href="/legal/terms" target="_blank" className="font-medium underline underline-offset-4">service terms</a>. Two free revision rounds are included within 14 days of delivery.
                    </span>
                  </label>
                  {err.acceptTerms && <p className="mt-2 text-xs text-danger">{err.acceptTerms.message}</p>}
                </div>
              )}
            />
          </section>
        )}

        <div className="mt-8 flex items-center gap-2 border-t border-border pt-5">
          {step > 0 ? (
            <Button type="button" onClick={back}>
              <ArrowLeft /> Back
            </Button>
          ) : (
            <Button type="button" onClick={() => router.push("/orders")}>
              Cancel
            </Button>
          )}
          <span className="ml-auto text-xs text-muted-foreground">Draft autosaved</span>
          {step < orderSteps.length - 1 ? (
            <Button type="button" variant="primary" onClick={next}>
              Continue <ArrowRight />
            </Button>
          ) : (
            <Button type="submit" variant="primary" disabled={formState.isSubmitting}>
              {formState.isSubmitting ? "Placing order…" : `Place order · ${formatCurrency(q.totalCents)}`}
            </Button>
          )}
        </div>
      </Card>

      {/* Summary */}
      <aside className="xl:sticky xl:top-8 xl:self-start">
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Order summary</h2>
          <div className="flex flex-col gap-3">
            <SummaryRow icon={<Tag />} title={type.label} sub={`$${(rateOf(type.id) / 100).toFixed(2)} per word`} />
            <SummaryRow icon={<Hash />} title={`${formatNumber(q.totalWords)} words`} sub={values.quantity > 1 ? `${values.quantity} × ${formatNumber(values.wordCount)}` : "Single piece"} />
            <SummaryRow icon={<Timer />} title={TURNAROUNDS[values.turnaround].label} sub={TURNAROUNDS[values.turnaround].hint} />
            <SummaryRow icon={<Gauge />} title={`${TIERS[values.tier].label} writer`} sub={TIERS[values.tier].hint} />
            <SummaryRow icon={<CalendarClock />} title={`Est. ${format(due, "EEE, MMM d")}`} sub="Estimated delivery" />
          </div>
          <dl className="mt-5 flex flex-col gap-2 border-t border-border pt-4 text-[13px]">
            {q.lines.map((l) => (
              <div key={l.label} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{l.label}</dt>
                <dd className="tabular-nums">{formatCurrency(l.cents)}</dd>
              </div>
            ))}
            <div className="mt-2 flex items-baseline justify-between border-t border-border pt-3">
              <dt className="font-semibold">Total</dt>
              <dd className="text-xl font-semibold tabular-nums">{formatCurrency(q.totalCents)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-right text-xs text-muted-foreground">${(q.effectiveRateCents / 100).toFixed(3)} effective per word</p>
        </Card>
      </aside>
    </form>
  );
}

function StepHeading({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <div className="mb-5">
      <h2 id={id} className="text-[17px] font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
    </div>
  );
}

function SummaryRow({ icon, title, sub }: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3.5 rounded-lg border border-border px-4 py-3 shadow-card">
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card shadow-card [&_svg]:size-4">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{sub}</span>
      </span>
    </div>
  );
}

function TagInput({ id, value, onChange }: { id: string; value: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = React.useState("");
  const add = (raw: string) => {
    const v = raw.trim().replace(/,$/, "");
    if (v && !value.includes(v) && value.length < 10) onChange([...value, v]);
    setDraft("");
  };
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card px-2 py-1.5 shadow-[0_1px_1px_rgb(10_10_10/0.02)] focus-within:border-foreground/40 focus-within:ring-[3px] focus-within:ring-foreground/[0.06]">
      {value.map((k) => (
        <span key={k} className="inline-flex h-6 items-center gap-1 rounded bg-muted pl-2 pr-1 text-xs font-medium">
          {k}
          <button type="button" aria-label={`Remove ${k}`} onClick={() => onChange(value.filter((x) => x !== k))} className="rounded p-0.5 text-muted-foreground hover:bg-border hover:text-foreground">
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => draft && add(draft)}
        placeholder={value.length ? "" : "content strategy, b2b saas…"}
        className="h-7 min-w-32 flex-1 bg-transparent px-1 text-[13px] outline-none placeholder:text-subtle-foreground"
      />
    </div>
  );
}
