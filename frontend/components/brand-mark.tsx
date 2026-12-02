import { cn } from "@/lib/utils";

export const PRODUCT_NAME = "Prior_Auth";
export const AUTHOR_NAME = "Prajjawal";

/** Shield-and-check icon, drawn inline so it stays crisp at any size. */
export function BrandIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn("h-10 w-10 shrink-0", className)}>
      <defs>
        <linearGradient id="pa-brand-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E88E5" />
          <stop offset="100%" stopColor="#0B3D91" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="10" fill="url(#pa-brand-bg)" />
      <path
        d="M20 8.5 29.5 12v7.2c0 6-4 10.6-9.5 12.3-5.5-1.7-9.5-6.3-9.5-12.3V12L20 8.5Z"
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="m15.8 20.2 3 3 5.6-6" fill="none" stroke="#7FE3F5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Product mark: icon plus the wordmark as text, so it takes the colour of its context
 * (white on the dark welcome screen, navy on light pages).
 */
export function BrandMark({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <BrandIcon />
      <div className="leading-tight text-left">
        <div className="text-lg font-extrabold tracking-[0.06em]">{PRODUCT_NAME}</div>
        {!compact && <div className="text-[11px] opacity-70">AI-assisted prior authorization review</div>}
      </div>
    </div>
  );
}
