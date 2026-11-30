"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FolderKanban, Plus, SearchX, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/shared/empty-state";
import { CollectionStatus } from "@/components/shared/collection-status";
import { ListSkeleton } from "@/components/shared/list-skeleton";
import {
  FilterSelect,
  ListToolbar,
  ResultCount,
  SearchInput,
  SortSelect,
  ViewToggle,
  type ViewMode,
} from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCollection } from "@/hooks/use-collection";
import { portfolioRepository } from "@/lib/repositories";
import { matchesQuery, sortRecords, type SortKey } from "@/lib/utils/collection";
import { cn } from "@/lib/utils";
import { PORTFOLIO_SERVICES, SERVICE_LABELS, type PortfolioProject } from "@/types/portfolio";
import { ProjectActions, setProjectPublished } from "./project-actions";
import { ProjectCover } from "./project-cover";
import { SiteChips } from "./site-chips";

type StatusFilter = "all" | "published" | "draft" | "archived";
type SiteFilter = "all" | "africonnect" | "lumina" | "none";

const DEFAULT_FILTERS = {
  query: "",
  service: "all",
  status: "all" as StatusFilter,
  year: "all",
  site: "all" as SiteFilter,
  sort: "order" as SortKey,
};

export function PortfolioList() {
  const projects = useCollection(portfolioRepository);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [view, setView] = useState<ViewMode>("list");

  const set = <K extends keyof typeof DEFAULT_FILTERS>(key: K, value: (typeof DEFAULT_FILTERS)[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const years = useMemo(
    () => [...new Set((projects ?? []).map((p) => p.project_year))].sort((a, b) => b - a),
    [projects],
  );

  const { visible, pool } = useMemo(() => {
    const all = projects ?? [];
    const pool = all.filter((p) => (filters.status === "archived" ? p.archived_at : !p.archived_at));
    const filtered = pool.filter((p) => {
      if (!matchesQuery(filters.query, p.name, p.category, p.slug)) return false;
      if (filters.service !== "all" && p.service !== filters.service) return false;
      if (filters.status === "published" && !p.is_published) return false;
      if (filters.status === "draft" && p.is_published) return false;
      if (filters.year !== "all" && String(p.project_year) !== filters.year) return false;
      if (filters.site === "africonnect" && !p.show_on_africonnect) return false;
      if (filters.site === "lumina" && !p.show_on_lumina_cube) return false;
      if (filters.site === "none" && (p.show_on_africonnect || p.show_on_lumina_cube)) return false;
      return true;
    });
    return { visible: sortRecords(filtered, filters.sort, (p) => p.name), pool };
  }, [projects, filters]);

  const archivedCount = (projects ?? []).filter((p) => p.archived_at).length;
  const activeCount = [
    filters.service !== "all",
    filters.status !== "all",
    filters.site !== "all",
    filters.year !== "all",
  ].filter(Boolean).length;
  const filtersActive = activeCount > 0 || filters.query !== "";

  const newButton = (
    <Button asChild>
      <Link href="/portfolio/new">
        <Plus />
        New project
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader title="Portfolio" count={projects ? projects.length - archivedCount : undefined} actions={newButton} />

      <ListToolbar
        activeCount={activeCount}
        onClear={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort })}
        search={
          <SearchInput
            label="Search projects"
            placeholder="Search projects"
            value={filters.query}
            onChange={(value) => set("query", value)}
          />
        }
        filters={
          <>
            <FilterSelect
              label="Service"
              value={filters.service}
              onChange={(value) => set("service", value)}
              options={[
                { value: "all", label: "All services" },
                ...PORTFOLIO_SERVICES.map((s) => ({ value: s, label: SERVICE_LABELS[s] })),
              ]}
            />
            <FilterSelect
              label="Status"
              value={filters.status}
              onChange={(value) => set("status", value as StatusFilter)}
              options={[
                { value: "all", label: "All statuses" },
                { value: "published", label: "Published" },
                { value: "draft", label: "Draft" },
                { value: "archived", label: `Archived${archivedCount ? ` (${archivedCount})` : ""}` },
              ]}
            />
            <FilterSelect
              label="Website"
              value={filters.site}
              onChange={(value) => set("site", value as SiteFilter)}
              options={[
                { value: "all", label: "All websites" },
                { value: "africonnect", label: "AfriConnect" },
                { value: "lumina", label: "Lumina Cube" },
                { value: "none", label: "No website" },
              ]}
            />
            <FilterSelect
              label="Year"
              value={filters.year}
              onChange={(value) => set("year", value)}
              options={[{ value: "all", label: "All years" }, ...years.map((y) => ({ value: String(y), label: String(y) }))]}
            />
          </>
        }
        sort={<SortSelect value={filters.sort} onChange={(value) => set("sort", value)} />}
        view={<ViewToggle value={view} onChange={setView} />}
      />

      {projects === null ? (
        <CollectionStatus repository={portfolioRepository} skeleton={<ListSkeleton />} />
      ) : projects.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No projects yet" action={newButton} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={filters.status === "archived" && activeCount === 1 && !filters.query ? "No archived projects" : "No matching projects"}
          action={
            filtersActive ? (
              <Button variant="outline" onClick={() => setFilters(DEFAULT_FILTERS)}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <ResultCount shown={visible.length} total={pool.length} />
          {view === "list" ? (
            <ProjectTable projects={visible} all={projects} />
          ) : (
            <ProjectGrid projects={visible} all={projects} />
          )}
        </>
      )}
    </>
  );
}

function ProjectStatus({ project }: { project: PortfolioProject }) {
  if (project.archived_at) return <StatusBadge tone="archived">Archived</StatusBadge>;
  return project.is_published ? (
    <StatusBadge tone="live">Published</StatusBadge>
  ) : (
    <StatusBadge tone="draft">Draft</StatusBadge>
  );
}

function PublishSwitch({ project }: { project: PortfolioProject }) {
  const archived = Boolean(project.archived_at);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">
          <Switch
            checked={project.is_published}
            disabled={archived}
            onCheckedChange={(checked) => void setProjectPublished(project, checked)}
            aria-label={`${project.is_published ? "Unpublish" : "Publish"} ${project.name}`}
          />
        </span>
      </TooltipTrigger>
      <TooltipContent>{archived ? "Restore to publish" : project.is_published ? "Published" : "Draft"}</TooltipContent>
    </Tooltip>
  );
}

function ProjectName({ project }: { project: PortfolioProject }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Link
        href={`/portfolio/${project.id}/edit`}
        className="truncate font-medium text-foreground outline-none after:absolute after:inset-0 hover:text-forest focus-visible:underline"
      >
        {project.name}
      </Link>
      {project.featured && (
        <Star aria-label="Featured" className="size-3.5 shrink-0 fill-lime text-[#7FA83A]" />
      )}
    </span>
  );
}

function ProjectTable({ projects, all }: { projects: PortfolioProject[]; all: PortfolioProject[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      {/* Desktop / tablet table */}
      <table className="hidden w-full text-sm md:table">
        <thead>
          <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
            <th scope="col" className="py-2.5 pr-3 pl-4 font-medium">Project</th>
            <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">Service</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Year</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Websites</th>
            <th scope="col" className="hidden px-3 py-2.5 text-right font-medium xl:table-cell">Order</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Published</th>
            <th scope="col" className="w-12 py-2.5 pr-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {projects.map((project) => (
            <tr key={project.id} className={cn("group transition-colors hover:bg-muted/30", project.archived_at && "text-muted-foreground")}>
              <td className="py-2.5 pr-3 pl-4">
                <div className="relative flex min-w-0 items-center gap-3">
                  <ProjectCover
                    imageId={project.image_storage_path}
                    label={project.label}
                    name={project.name}
                    gradientFrom={project.gradient_from}
                    gradientTo={project.gradient_to}
                    size="thumb"
                    className="h-10 w-14 shrink-0 rounded-md"
                  />
                  <div className="min-w-0">
                    <ProjectName project={project} />
                    <p className="truncate text-xs text-muted-foreground">{project.category}</p>
                  </div>
                </div>
              </td>
              <td className="hidden px-3 py-2.5 text-muted-foreground lg:table-cell">{SERVICE_LABELS[project.service]}</td>
              <td className="tabular px-3 py-2.5 text-muted-foreground">{project.project_year}</td>
              <td className="px-3 py-2.5">
                <SiteChips project={project} />
              </td>
              <td className="tabular hidden px-3 py-2.5 text-right text-muted-foreground xl:table-cell">{project.sort_order}</td>
              <td className="px-3 py-2.5">
                {project.archived_at ? <ProjectStatus project={project} /> : <PublishSwitch project={project} />}
              </td>
              <td className="py-2.5 pr-3 text-right">
                <ProjectActions project={project} all={all} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile list */}
      <ul className="divide-y md:hidden">
        {projects.map((project) => (
          <li key={project.id} className="relative flex items-center gap-3 px-4 py-3">
            <ProjectCover
              imageId={project.image_storage_path}
              label={project.label}
              name={project.name}
              gradientFrom={project.gradient_from}
              gradientTo={project.gradient_to}
              size="thumb"
              className="h-11 w-14 shrink-0 rounded-md"
            />
            <div className="min-w-0 flex-1">
              <ProjectName project={project} />
              <p className="truncate text-xs text-muted-foreground">
                {project.category} · {project.project_year}
              </p>
            </div>
            <ProjectStatus project={project} />
            <div className="relative z-10">
              <ProjectActions project={project} all={all} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProjectGrid({ projects, all }: { projects: PortfolioProject[]; all: PortfolioProject[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <li
          key={project.id}
          className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-[0_6px_24px_-12px_rgb(18_60_42/0.25)]"
        >
          <ProjectCover
            imageId={project.image_storage_path}
            imageAlt={project.image_alt}
            label={project.label}
            name={project.name}
            gradientFrom={project.gradient_from}
            gradientTo={project.gradient_to}
            className={cn("aspect-[16/10] w-full", project.archived_at && "opacity-60 grayscale")}
          />
          <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="min-w-0">
              <ProjectName project={project} />
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {project.category} · {project.project_year}
              </p>
            </div>
            <div className="mt-auto flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <ProjectStatus project={project} />
                {!project.archived_at && <SiteChips project={project} />}
              </div>
              <div className="relative z-10">
                <ProjectActions project={project} all={all} />
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
