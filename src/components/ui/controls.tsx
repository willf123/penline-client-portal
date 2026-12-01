"use client";

import * as React from "react";
import { Select as S, Switch as Sw, Checkbox as Cb, Tabs as Tb, RadioGroup as RG, Slider as Sl } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------------- Select ---------------- */

export interface SelectOption {
  value: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
}

export function Select({
  value,
  defaultValue,
  onValueChange,
  options,
  placeholder,
  icon,
  className,
  id,
  name,
  "aria-label": ariaLabel,
}: {
  value?: string;
  defaultValue?: string;
  onValueChange?: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  className?: string;
  id?: string;
  name?: string;
  "aria-label"?: string;
}) {
  return (
    <S.Root value={value} defaultValue={defaultValue} onValueChange={onValueChange} name={name}>
      <S.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "flex h-10 w-full items-center gap-2 rounded-md border border-input bg-card px-3 text-left text-[13px] shadow-[0_1px_1px_rgb(10_10_10/0.02)] transition hover:border-border-strong focus-visible:border-foreground/40 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-foreground/[0.06] data-[placeholder]:text-subtle-foreground [&_svg]:size-4",
          className,
        )}
      >
        {icon && <span className="text-foreground/70">{icon}</span>}
        <span className="flex min-w-0 flex-1 items-center gap-2 truncate">
          <S.Value placeholder={placeholder} />
        </span>
        <S.Icon>
          <ChevronDown className="text-foreground/70" />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={6}
          className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-border bg-popover shadow-pop data-[state=open]:animate-scale-in"
        >
          <S.Viewport className="p-1">
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={o.value}
                className="relative flex cursor-pointer select-none items-center gap-2 rounded-md py-1.5 pl-2.5 pr-8 text-[13px] outline-none data-[highlighted]:bg-accent [&_svg]:size-4"
              >
                {o.icon}
                <S.ItemText>{o.label}</S.ItemText>
                <S.ItemIndicator className="absolute right-2">
                  <Check className="text-primary" />
                </S.ItemIndicator>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}

/* ---------------- Switch ---------------- */

export function Switch({ className, ...props }: React.ComponentProps<typeof Sw.Root>) {
  return (
    <Sw.Root
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-border-strong transition-colors data-[state=checked]:bg-primary disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <Sw.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[18px]" />
    </Sw.Root>
  );
}

/* ---------------- Checkbox ---------------- */

export function Checkbox({ className, ...props }: React.ComponentProps<typeof Cb.Root>) {
  return (
    <Cb.Root
      className={cn(
        "inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-border-strong bg-card transition data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        className,
      )}
      {...props}
    >
      <Cb.Indicator>
        <Check className="size-3" strokeWidth={3} />
      </Cb.Indicator>
    </Cb.Root>
  );
}

/* ---------------- Tabs ---------------- */

export const Tabs = Tb.Root;
export const TabsContent = Tb.Content;

export function TabsList({ className, ...props }: React.ComponentProps<typeof Tb.List>) {
  return <Tb.List className={cn("inline-flex items-center gap-1 rounded-lg bg-muted p-1", className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof Tb.Trigger>) {
  return (
    <Tb.Trigger
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-muted-foreground transition hover:text-foreground data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-card [&_svg]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}

/* ---------------- Radio cards ---------------- */

export const RadioGroup = RG.Root;

export function RadioCard({
  value,
  title,
  description,
  aside,
  icon,
  className,
}: {
  value: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  aside?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <RG.Item
      value={value}
      className={cn(
        "group relative flex w-full items-start gap-3 rounded-lg border border-border bg-card p-4 text-left shadow-card transition hover:border-border-strong data-[state=checked]:border-foreground data-[state=checked]:ring-1 data-[state=checked]:ring-foreground",
        className,
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold">{title}</span>
        {description && <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>}
      </span>
      {aside && <span className="text-[13px] font-semibold">{aside}</span>}
      <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-border-strong group-data-[state=checked]:border-foreground group-data-[state=checked]:bg-foreground">
        <RG.Indicator className="size-1.5 rounded-full bg-background" />
      </span>
    </RG.Item>
  );
}

/* ---------------- Slider ---------------- */

export function Slider({ className, ...props }: React.ComponentProps<typeof Sl.Root>) {
  return (
    <Sl.Root className={cn("relative flex h-5 w-full touch-none select-none items-center", className)} {...props}>
      <Sl.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-muted">
        <Sl.Range className="absolute h-full bg-foreground" />
      </Sl.Track>
      <Sl.Thumb
        aria-label="Value"
        className="block size-4 rounded-full border-2 border-foreground bg-card shadow transition hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-foreground/10"
      />
    </Sl.Root>
  );
}
