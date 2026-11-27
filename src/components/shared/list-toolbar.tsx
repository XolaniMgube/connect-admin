"use client";

import { useState } from "react";
import { LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { SORT_OPTIONS, type SortKey } from "@/lib/utils/collection";

interface ListToolbarProps {
  search: React.ReactNode;
  filters: React.ReactNode;
  sort: React.ReactNode;
  view?: React.ReactNode;
  activeCount: number;
  onClear: () => void;
}

/**
 * Search, filters, sort and view controls. Inline from tablet up;
 * on phones, filters and sort move into a bottom sheet.
 */
export function ListToolbar({ search, filters, sort, view, activeCount, onClear }: ListToolbarProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-4">
      {/* Tablet and desktop */}
      <div className="hidden flex-wrap items-center gap-2 md:flex">
        {search}
        {filters}
        {activeCount > 0 && <ClearFiltersButton onClick={onClear} />}
        <div className="ml-auto flex items-center gap-2">
          {sort}
          {view}
        </div>
      </div>

      {/* Phone */}
      <div className="flex items-center gap-2 md:hidden">
        <div className="min-w-0 flex-1">{search}</div>
        <Button variant="outline" className="relative bg-card" onClick={() => setOpen(true)} aria-label="Filters and sort">
          <SlidersHorizontal />
          {activeCount > 0 && (
            <span className="tabular grid size-4.5 place-items-center rounded-full bg-forest text-[10px] text-white">
              {activeCount}
            </span>
          )}
        </Button>
        {view}
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl md:hidden">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription className="sr-only">Filter and sort the list</SheetDescription>
          </SheetHeader>
          <div className="grid gap-3 px-4 [&_[data-slot=select-trigger]]:w-full">
            {filters}
            {sort}
          </div>
          <SheetFooter className="flex-row">
            <Button variant="outline" className="flex-1" onClick={onClear} disabled={activeCount === 0}>
              Clear
            </Button>
            <Button className="flex-1" onClick={() => setOpen(false)}>
              Done
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <div className="relative w-full md:w-60">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="pl-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export interface FilterOption {
  value: string;
  label: string;
}

/** Compact select. The first option is treated as "no filter". */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  className?: string;
}) {
  const active = value !== options[0]?.value;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          active && "border-forest/40 bg-accent text-forest",
          className,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ClearFiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className="text-muted-foreground">
      Clear
    </Button>
  );
}

export type ViewMode = "list" | "grid";

export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (value: ViewMode) => void }) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      spacing={0}
      value={value}
      onValueChange={(next) => next && onChange(next as ViewMode)}
      aria-label="View"
      className="bg-card"
    >
      <ToggleGroupItem value="list" aria-label="List view" className="size-9">
        <List />
      </ToggleGroupItem>
      <ToggleGroupItem value="grid" aria-label="Grid view" className="size-9">
        <LayoutGrid />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

export function ResultCount({ shown, total }: { shown: number; total: number }) {
  if (shown === total) return null;
  return (
    <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
      Showing {shown} of {total}
    </p>
  );
}

export function SortSelect({ value, onChange }: { value: SortKey; onChange: (value: SortKey) => void }) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as SortKey)}>
      <SelectTrigger aria-label="Sort by" className="text-muted-foreground md:border-transparent md:bg-transparent">
        <span className="flex items-center gap-1.5">
          <span className="md:hidden">Sort:</span>
          <span className="text-foreground md:text-muted-foreground">
            <SelectValue />
          </span>
        </span>
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {SORT_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
