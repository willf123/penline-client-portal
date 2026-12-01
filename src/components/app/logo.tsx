import { cn } from "@/lib/utils";
import { site } from "@/lib/site";

/** Brand mark: two slanted strokes — a nib in motion. */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <path d="M4 27 15.5 5h6.5L10.5 27H4Z" fill="var(--primary)" />
      <path d="M14 27 25.5 5H30L18.5 27H14Z" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className, mark = 26 }: { className?: string; mark?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark size={mark} />
      <span className="text-[17px]">{site.name}</span>
    </span>
  );
}
