import { cn } from "@/lib/utils";

/** A trunk cross-section: growth rings that open toward the newest one. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden className={cn("size-7 text-primary", className)}>
    <circle cx="15" cy="17" r="1.6" fill="currentColor" stroke="none" />
    <path d="M19.9 14.2a5.7 5.7 0 1 1-3-2.6" />
    <path d="M24.4 11.8a10.6 10.6 0 1 1-6.2-5" />
    <path d="M23.5 4.6a14 14 0 0 1 4 3.9" />
  </svg>
);
export const Logo = () => (
  <span className="inline-flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
    <LogoMark /> GrowthOS
  </span>
);
