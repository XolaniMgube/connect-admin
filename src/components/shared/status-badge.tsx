import { cn } from "@/lib/utils";

type Tone = "live" | "draft" | "muted" | "archived" | "sample";

const TONES: Record<Tone, string> = {
  live: "bg-[#E4F5D0] text-[#1D5233] border-[#C4E3A4]",
  draft: "bg-muted text-muted-foreground border-border",
  muted: "bg-card text-muted-foreground border-border",
  archived: "bg-[#F6EFE3] text-[#7A5418] border-[#EADBC0]",
  sample: "bg-card text-muted-foreground border-dashed border-input",
};

const DOTS: Partial<Record<Tone, string>> = {
  live: "bg-[#3B9B4F]",
  draft: "bg-[#9AA79E]",
  archived: "bg-[#C38A2E]",
};

export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full border px-2 text-xs font-medium whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {DOTS[tone] && <span aria-hidden className={cn("size-1.5 rounded-full", DOTS[tone])} />}
      {children}
    </span>
  );
}
