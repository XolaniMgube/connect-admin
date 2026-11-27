"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Plus, PowerOff, Power, SearchX, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/shared/empty-state";
import { ListSkeleton } from "@/components/shared/list-skeleton";
import {
  FilterSelect,
  ListToolbar,
  ResultCount,
  SearchInput,
  SortSelect,
} from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { RecordActions, runAction } from "@/components/shared/record-actions";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCollection } from "@/hooks/use-collection";
import { serviceRepository } from "@/lib/repositories";
import { archiveService, deleteService, ICONS, priceSummary } from "@/lib/services";
import { matchesQuery, sortRecords, type SortKey } from "@/lib/utils/collection";
import { cn } from "@/lib/utils";
import { PORTFOLIO_SERVICES, SERVICE_LABELS } from "@/types/portfolio";
import type { Service } from "@/types/service";

type StatusFilter = "all" | "active" | "inactive" | "archived";

const DEFAULT_FILTERS = {
  query: "",
  category: "all",
  status: "all" as StatusFilter,
  sort: "order" as SortKey,
};

export function ServiceList() {
  const services = useCollection(serviceRepository);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const set = <K extends keyof typeof DEFAULT_FILTERS>(key: K, value: (typeof DEFAULT_FILTERS)[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const { visible, pool } = useMemo(() => {
    const all = services ?? [];
    const pool = all.filter((s) => (filters.status === "archived" ? s.archived_at : !s.archived_at));
    const filtered = pool.filter((s) => {
      if (!matchesQuery(filters.query, s.name, s.short_description)) return false;
      if (filters.category !== "all" && s.category !== filters.category) return false;
      if (filters.status === "active" && !s.is_active) return false;
      if (filters.status === "inactive" && s.is_active) return false;
      return true;
    });
    return { visible: sortRecords(filtered, filters.sort, (s) => s.name), pool };
  }, [services, filters]);

  const archivedCount = (services ?? []).filter((s) => s.archived_at).length;
  const activeCount = [filters.category !== "all", filters.status !== "all"].filter(Boolean).length;
  const filtersActive = activeCount > 0 || filters.query !== "";

  const newButton = (
    <Button asChild>
      <Link href="/services/new">
        <Plus />
        New service
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Services & Pricing"
        count={services ? services.length - archivedCount : undefined}
        actions={newButton}
      />

      <ListToolbar
        activeCount={activeCount}
        onClear={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort })}
        search={
          <SearchInput
            label="Search services"
            placeholder="Search services"
            value={filters.query}
            onChange={(value) => set("query", value)}
          />
        }
        filters={
          <>
            <FilterSelect
              label="Category"
              value={filters.category}
              onChange={(value) => set("category", value)}
              options={[
                { value: "all", label: "All categories" },
                ...PORTFOLIO_SERVICES.map((c) => ({ value: c, label: SERVICE_LABELS[c] })),
              ]}
            />
            <FilterSelect
              label="Status"
              value={filters.status}
              onChange={(value) => set("status", value as StatusFilter)}
              options={[
                { value: "all", label: "All statuses" },
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
                { value: "archived", label: `Archived${archivedCount ? ` (${archivedCount})` : ""}` },
              ]}
            />
          </>
        }
        sort={<SortSelect value={filters.sort} onChange={(value) => set("sort", value)} />}
      />

      {services === null ? (
        <ListSkeleton rows={4} />
      ) : services.length === 0 ? (
        <EmptyState icon={Tags} title="No services yet" action={newButton} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={filters.status === "archived" && activeCount === 1 && !filters.query ? "No archived services" : "No matching services"}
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
          <ul className="space-y-3">
            {visible.map((service) => (
              <ServiceRow key={service.id} service={service} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function ServiceRow({ service }: { service: Service }) {
  const Icon = ICONS[service.icon].icon;
  const archived = Boolean(service.archived_at);
  const dimmed = archived || !service.is_active;

  return (
    <li className="group relative flex flex-col gap-4 rounded-2xl border bg-card p-4 transition-shadow hover:shadow-[0_6px_24px_-12px_rgb(18_60_42/0.25)] sm:flex-row sm:items-center sm:p-5">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-forest",
            dimmed && "opacity-60",
          )}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link
              href={`/services/${service.id}/edit`}
              className="truncate font-medium outline-none after:absolute after:inset-0 hover:text-forest focus-visible:underline"
            >
              {service.name}
            </Link>
            {archived ? (
              <StatusBadge tone="archived">Archived</StatusBadge>
            ) : (
              !service.is_active && <StatusBadge tone="draft">Inactive</StatusBadge>
            )}
            {service.is_sample && <StatusBadge tone="sample">Sample</StatusBadge>}
          </div>
          <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{service.short_description}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span>{SERVICE_LABELS[service.category]}</span>
            <span aria-hidden>·</span>
            <span className="font-medium text-foreground">{priceSummary(service)}</span>
            {service.packages.length > 0 && (
              <>
                <span aria-hidden>·</span>
                <span>
                  {service.packages.length} {service.packages.length === 1 ? "package" : "packages"}
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 border-t pt-3 sm:justify-end sm:border-0 sm:pt-0">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Website</span>
          <WebsiteSwitch service={service} />
        </div>
        <ServiceActions service={service} />
      </div>
    </li>
  );
}

function WebsiteSwitch({ service }: { service: Service }) {
  const blocked = Boolean(service.archived_at) || !service.is_active;
  const label = service.archived_at
    ? "Restore to show on website"
    : !service.is_active
      ? "Inactive services are hidden"
      : service.show_on_website
        ? "On website"
        : "Hidden from website";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">
          <Switch
            checked={service.show_on_website && !blocked}
            disabled={blocked}
            aria-label={`Show ${service.name} on website`}
            onCheckedChange={(checked) =>
              void runAction(
                () => serviceRepository.update(service.id, { show_on_website: checked }),
                checked ? `${service.name} is on the website` : `${service.name} is hidden`,
                checked && service.is_sample ? "This is a sample entry with placeholder content." : undefined,
              )
            }
          />
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function ServiceActions({ service }: { service: Service }) {
  const archived = Boolean(service.archived_at);
  return (
    <RecordActions
      name={service.name}
      noun="service"
      editHref={`/services/${service.id}/edit`}
      archived={archived}
      onArchive={() =>
        runAction(
          () => archiveService(service),
          `Archived ${service.name}`,
          service.show_on_website ? "Hidden from the website." : undefined,
        )
      }
      onRestore={() => runAction(() => serviceRepository.restore(service.id), `Restored ${service.name}`)}
      onDelete={() => runAction(() => deleteService(service), `Deleted ${service.name}`)}
    >
      {!archived && service.is_active && (
        <DropdownMenuItem
          onSelect={() =>
            void runAction(
              () => serviceRepository.update(service.id, { show_on_website: !service.show_on_website }),
              service.show_on_website ? "Hidden from website" : "Shown on website",
            )
          }
        >
          {service.show_on_website ? <EyeOff /> : <Eye />}
          {service.show_on_website ? "Hide from website" : "Show on website"}
        </DropdownMenuItem>
      )}
      {!archived && (
        <DropdownMenuItem
          onSelect={() =>
            void runAction(
              () => serviceRepository.update(service.id, { is_active: !service.is_active }),
              service.is_active ? `${service.name} deactivated` : `${service.name} activated`,
            )
          }
        >
          {service.is_active ? <PowerOff /> : <Power />}
          {service.is_active ? "Deactivate" : "Activate"}
        </DropdownMenuItem>
      )}
    </RecordActions>
  );
}
