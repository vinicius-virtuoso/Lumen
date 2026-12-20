import { cn } from "@/lib/utils";

/** The Lumen mark: a lens with a point of light, the idea of "only what is lit for you". */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("grid place-items-center rounded-xl bg-primary text-primary-foreground", className)}>
      <svg viewBox="0 0 24 24" className="size-[62%]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 7.5a4.5 4.5 0 0 1 4.5 4.5" />
        <circle cx="16.8" cy="7.2" r="1.7" fill="var(--chart-2)" stroke="none" />
      </svg>
    </span>
  );
}
