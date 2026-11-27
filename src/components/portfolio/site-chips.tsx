import { Check } from "lucide-react";
import { SITE_LABELS, type SiteKey } from "@/lib/portfolio";
import { cn } from "@/lib/utils";
import type { PortfolioProject } from "@/types/portfolio";

/** Which websites a project is assigned to. Dimmed while unpublished. */
export function SiteChips({ project, className }: { project: PortfolioProject; className?: string }) {
  const sites: { key: SiteKey; on: boolean }[] = [
    { key: "africonnect", on: project.show_on_africonnect },
    { key: "lumina", on: project.show_on_lumina_cube },
  ];
  const live = project.is_published && !project.archived_at;
  const anyOn = sites.some((site) => site.on);

  if (!anyOn) return <span className={cn("text-xs text-muted-foreground", className)}>No site</span>;

  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {sites
        .filter((site) => site.on)
        .map((site) => (
          <span
            key={site.key}
            title={live ? `Shown on ${SITE_LABELS[site.key]}` : `Assigned to ${SITE_LABELS[site.key]} · not published`}
            className={cn(
              "inline-flex h-5 items-center gap-1 rounded-md border px-1.5 text-[11px] font-medium whitespace-nowrap",
              live ? "border-forest/20 bg-accent text-forest" : "border-dashed text-muted-foreground",
            )}
          >
            {live && <Check className="size-3" />}
            {SITE_LABELS[site.key]}
          </span>
        ))}
    </span>
  );
}
