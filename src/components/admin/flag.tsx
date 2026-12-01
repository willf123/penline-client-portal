/** Minimal inline flags (emoji flags don't render on Windows). */
export function Flag({ code, className }: { code: string; className?: string }) {
  const common = { width: 20, height: 14, viewBox: "0 0 20 14", className, "aria-hidden": true } as const;
  switch (code) {
    case "US":
      return (
        <svg {...common}>
          <rect width="20" height="14" rx="2" fill="#fff" />
          {[0, 2, 4, 6, 8, 10, 12].map((y) => (
            <rect key={y} y={y} width="20" height="1.08" fill="#d22f27" />
          ))}
          <rect width="9" height="7.5" rx="1" fill="#1e50a0" />
        </svg>
      );
    case "GB":
      return (
        <svg {...common}>
          <rect width="20" height="14" rx="2" fill="#1e50a0" />
          <path d="M0 0l20 14M20 0L0 14" stroke="#fff" strokeWidth="2.5" />
          <path d="M10 0v14M0 7h20" stroke="#fff" strokeWidth="4" />
          <path d="M10 0v14M0 7h20" stroke="#d22f27" strokeWidth="2" />
        </svg>
      );
    case "CA":
      return (
        <svg {...common}>
          <rect width="20" height="14" rx="2" fill="#fff" />
          <rect width="5" height="14" fill="#d22f27" />
          <rect x="15" width="5" height="14" fill="#d22f27" />
          <path d="M10 3.5l1 2 1.5-.5-.5 2.5 1-.5L10 10 7 7l1 .5-.5-2.5 1.5.5z" fill="#d22f27" />
        </svg>
      );
    case "AU":
      return (
        <svg {...common}>
          <rect width="20" height="14" rx="2" fill="#1e50a0" />
          <circle cx="14" cy="9" r="1.2" fill="#fff" />
          <circle cx="5" cy="10.5" r="1.4" fill="#fff" />
          <circle cx="16" cy="4" r=".9" fill="#fff" />
        </svg>
      );
    case "DE":
      return (
        <svg {...common}>
          <rect width="20" height="14" rx="2" fill="#000" />
          <rect y="4.67" width="20" height="4.67" fill="#dd0000" />
          <rect y="9.33" width="20" height="4.67" rx="0" fill="#ffce00" />
        </svg>
      );
    default:
      return (
        <span className="inline-flex h-3.5 w-5 items-center justify-center rounded-sm bg-muted text-[8px] font-bold">{code}</span>
      );
  }
}

export const COUNTRIES = [
  { code: "US", name: "United States", dial: "+1" },
  { code: "CA", name: "Canada", dial: "+1" },
  { code: "GB", name: "United Kingdom", dial: "+44" },
  { code: "AU", name: "Australia", dial: "+61" },
  { code: "DE", name: "Germany", dial: "+49" },
];
