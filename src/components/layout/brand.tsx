import { cn } from "@/lib/utils";

/** Placeholder mark until official logo artwork is supplied. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-[10px] bg-forest text-lime shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-[22px]" fill="none">
        <path d="M12 3.5 20.5 12 12 20.5 3.5 12Z" stroke="currentColor" strokeWidth="1.4" />
        <path d="M12 9.5v5M9.5 12h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function BrandWordmark({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <BrandMark />
      {!collapsed && (
        <div className="min-w-0 leading-none">
          <p className="truncate text-[15px] font-semibold tracking-tight text-forest">AfriConnect</p>
          <p className="mt-1 truncate text-[10px] font-medium tracking-[0.22em] text-muted-foreground uppercase">
            Connect Admin
          </p>
        </div>
      )}
    </div>
  );
}
