"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Plus, SearchX, UserCheck, UserX, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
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
import { RecordActions, runAction } from "@/components/shared/record-actions";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCollection } from "@/hooks/use-collection";
import { teamRepository } from "@/lib/repositories";
import { archiveMember, deleteMember } from "@/lib/team";
import { matchesQuery, sortRecords, type SortKey } from "@/lib/utils/collection";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/team";
import { MemberAvatar } from "./member-avatar";

type StatusFilter = "all" | "active" | "inactive" | "archived";
type WebsiteFilter = "all" | "shown" | "hidden";

const DEFAULT_FILTERS = {
  query: "",
  department: "all",
  status: "all" as StatusFilter,
  website: "all" as WebsiteFilter,
  sort: "order" as SortKey,
};

export function TeamList() {
  const members = useCollection(teamRepository);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [view, setView] = useState<ViewMode>("grid");

  const set = <K extends keyof typeof DEFAULT_FILTERS>(key: K, value: (typeof DEFAULT_FILTERS)[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const departments = useMemo(
    () => [...new Set((members ?? []).map((m) => m.department))].sort((a, b) => a.localeCompare(b)),
    [members],
  );

  const { visible, pool } = useMemo(() => {
    const all = members ?? [];
    const pool = all.filter((m) => (filters.status === "archived" ? m.archived_at : !m.archived_at));
    const filtered = pool.filter((m) => {
      if (!matchesQuery(filters.query, m.full_name, m.job_title, m.department)) return false;
      if (filters.department !== "all" && m.department !== filters.department) return false;
      if (filters.status === "active" && !m.is_active) return false;
      if (filters.status === "inactive" && m.is_active) return false;
      if (filters.website === "shown" && !m.show_on_website) return false;
      if (filters.website === "hidden" && m.show_on_website) return false;
      return true;
    });
    return { visible: sortRecords(filtered, filters.sort, (m) => m.full_name), pool };
  }, [members, filters]);

  const archivedCount = (members ?? []).filter((m) => m.archived_at).length;
  const activeCount = [filters.department !== "all", filters.status !== "all", filters.website !== "all"].filter(
    Boolean,
  ).length;
  const filtersActive = activeCount > 0 || filters.query !== "";

  const newButton = (
    <Button asChild>
      <Link href="/team/new">
        <Plus />
        New member
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader title="Team" count={members ? members.length - archivedCount : undefined} actions={newButton} />

      <ListToolbar
        activeCount={activeCount}
        onClear={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort })}
        search={
          <SearchInput
            label="Search team"
            placeholder="Search team"
            value={filters.query}
            onChange={(value) => set("query", value)}
          />
        }
        filters={
          <>
            <FilterSelect
              label="Department"
              value={filters.department}
              onChange={(value) => set("department", value)}
              options={[{ value: "all", label: "All departments" }, ...departments.map((d) => ({ value: d, label: d }))]}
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
            <FilterSelect
              label="Website"
              value={filters.website}
              onChange={(value) => set("website", value as WebsiteFilter)}
              options={[
                { value: "all", label: "Website: any" },
                { value: "shown", label: "On website" },
                { value: "hidden", label: "Hidden" },
              ]}
            />
          </>
        }
        sort={<SortSelect value={filters.sort} onChange={(value) => set("sort", value)} />}
        view={<ViewToggle value={view} onChange={setView} />}
      />

      {members === null ? (
        <CollectionStatus repository={teamRepository} skeleton={<ListSkeleton />} />
      ) : members.length === 0 ? (
        <EmptyState icon={Users} title="No team members yet" action={newButton} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={filters.status === "archived" && activeCount === 1 && !filters.query ? "No archived profiles" : "No matching profiles"}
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
          {view === "grid" ? <MemberGrid members={visible} /> : <MemberTable members={visible} />}
        </>
      )}
    </>
  );
}

function MemberBadges({ member, showActive = false }: { member: TeamMember; showActive?: boolean }) {
  return (
    <>
      {member.archived_at ? (
        <StatusBadge tone="archived">Archived</StatusBadge>
      ) : member.is_active ? (
        showActive && <StatusBadge tone="live">Active</StatusBadge>
      ) : (
        <StatusBadge tone="draft">Inactive</StatusBadge>
      )}
    </>
  );
}

function WebsiteSwitch({ member }: { member: TeamMember }) {
  const blocked = Boolean(member.archived_at) || !member.is_active;
  const label = member.archived_at
    ? "Restore to show on website"
    : !member.is_active
      ? "Inactive profiles are hidden"
      : member.show_on_website
        ? "On website"
        : "Hidden from website";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">
          <Switch
            checked={member.show_on_website && !blocked}
            disabled={blocked}
            aria-label={`Show ${member.full_name} on website`}
            onCheckedChange={(checked) =>
              void runAction(
                () => teamRepository.update(member.id, { show_on_website: checked }),
                checked ? `${member.full_name} is on the website` : `${member.full_name} is hidden`,
              )
            }
          />
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function MemberActions({ member }: { member: TeamMember }) {
  const archived = Boolean(member.archived_at);
  return (
    <RecordActions
      name={member.full_name}
      noun="profile"
      editHref={`/team/${member.id}/edit`}
      archived={archived}
      onArchive={() =>
        runAction(() => archiveMember(member), `Archived ${member.full_name}`, member.show_on_website ? "Hidden from the website." : undefined)
      }
      onRestore={() => runAction(() => teamRepository.restore(member.id), `Restored ${member.full_name}`)}
      onDelete={() => runAction(() => deleteMember(member), `Deleted ${member.full_name}`)}
    >
      {!archived && member.is_active && (
        <DropdownMenuItem
          onSelect={() =>
            void runAction(
              () => teamRepository.update(member.id, { show_on_website: !member.show_on_website }),
              member.show_on_website ? "Hidden from website" : "Shown on website",
            )
          }
        >
          {member.show_on_website ? <EyeOff /> : <Eye />}
          {member.show_on_website ? "Hide from website" : "Show on website"}
        </DropdownMenuItem>
      )}
      {!archived && (
        <DropdownMenuItem
          onSelect={() =>
            void runAction(
              () => teamRepository.update(member.id, { is_active: !member.is_active }),
              member.is_active ? `${member.full_name} marked inactive` : `${member.full_name} marked active`,
            )
          }
        >
          {member.is_active ? <UserX /> : <UserCheck />}
          {member.is_active ? "Mark inactive" : "Mark active"}
        </DropdownMenuItem>
      )}
    </RecordActions>
  );
}

function MemberName({ member }: { member: TeamMember }) {
  return (
    <Link
      href={`/team/${member.id}/edit`}
      className="block truncate font-medium outline-none after:absolute after:inset-0 hover:text-forest focus-visible:underline"
    >
      {member.full_name}
    </Link>
  );
}

function MemberGrid({ members }: { members: TeamMember[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((member) => (
        <li
          key={member.id}
          className={cn(
            "group relative flex flex-col rounded-2xl border bg-card p-5 transition-shadow hover:shadow-[0_6px_24px_-12px_rgb(18_60_42/0.25)]",
            member.archived_at && "bg-card/60",
          )}
        >
          <div className="flex items-start gap-4">
            <MemberAvatar
              photoId={member.photo_storage_path}
              name={member.full_name}
              alt={member.photo_alt}
              className={cn("size-14 text-base", (member.archived_at || !member.is_active) && "opacity-60")}
            />
            <div className="min-w-0 flex-1 pt-1">
              <MemberName member={member} />
              <p className="truncate text-sm text-muted-foreground">{member.job_title}</p>
              {(member.archived_at || !member.is_active) && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <MemberBadges member={member} />
                </div>
              )}
            </div>
            <div className="relative z-10 -mt-1 -mr-2">
              <MemberActions member={member} />
            </div>
          </div>
          {member.short_bio && (
            <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">{member.short_bio}</p>
          )}
          <div className="mt-auto pt-4">
            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <span className="truncate text-xs text-muted-foreground">{member.department}</span>
              <div className="relative z-10 flex shrink-0 items-center gap-2">
                <span className="text-xs text-muted-foreground">Website</span>
                <WebsiteSwitch member={member} />
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function MemberTable({ members }: { members: TeamMember[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <table className="w-full text-sm">
        <thead className="hidden md:table-header-group">
          <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
            <th scope="col" className="py-2.5 pr-3 pl-4 font-medium">Member</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Department</th>
            <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">Status</th>
            <th scope="col" className="hidden px-3 py-2.5 text-right font-medium xl:table-cell">Order</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Website</th>
            <th scope="col" className="w-12 py-2.5 pr-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {members.map((member) => (
            <tr key={member.id} className="transition-colors hover:bg-muted/30">
              <td className="py-2.5 pr-3 pl-4">
                <div className="relative flex min-w-0 items-center gap-3">
                  <MemberAvatar photoId={member.photo_storage_path} name={member.full_name} alt={member.photo_alt} className="size-9 text-xs" />
                  <div className="min-w-0">
                    <MemberName member={member} />
                    <p className="truncate text-xs text-muted-foreground">
                      {member.job_title}
                      <span className="md:hidden"> · {member.department}</span>
                    </p>
                  </div>
                </div>
              </td>
              <td className="hidden px-3 py-2.5 text-muted-foreground md:table-cell">{member.department}</td>
              <td className="hidden px-3 py-2.5 lg:table-cell">
                <span className="flex gap-1.5">
                  <MemberBadges member={member} showActive />
                </span>
              </td>
              <td className="tabular hidden px-3 py-2.5 text-right text-muted-foreground xl:table-cell">{member.sort_order}</td>
              <td className="px-3 py-2.5">
                <WebsiteSwitch member={member} />
              </td>
              <td className="py-2.5 pr-3 text-right">
                <MemberActions member={member} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
