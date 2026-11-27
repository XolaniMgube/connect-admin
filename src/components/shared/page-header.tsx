import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  count?: number;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, count, actions, children, className }: PageHeaderProps) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3", className)}>
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="truncate text-2xl font-semibold tracking-tight text-forest sm:text-[28px]">
          {title}
        </h1>
        {count !== undefined && (
          <span className="tabular rounded-full border border-forest/20 bg-accent px-2.5 py-0.5 text-sm font-medium text-forest">
            {String(count).padStart(2, "0")}
          </span>
        )}
        {children}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
