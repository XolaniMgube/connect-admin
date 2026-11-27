import type { BaseRecord } from "@/types/common";

export function nextSortOrder(items: readonly BaseRecord[]): number {
  return items.reduce((max, item) => Math.max(max, item.sort_order), 0) + 1;
}

export type SortKey = "order" | "name" | "updated";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "order", label: "Display order" },
  { value: "name", label: "Name" },
  { value: "updated", label: "Last updated" },
];

export function sortRecords<T extends BaseRecord>(
  items: T[],
  key: SortKey,
  getName: (item: T) => string,
): T[] {
  const sorted = [...items];
  if (key === "name") sorted.sort((a, b) => getName(a).localeCompare(getName(b)));
  else if (key === "updated") sorted.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  else sorted.sort((a, b) => a.sort_order - b.sort_order || getName(a).localeCompare(getName(b)));
  return sorted;
}

export function matchesQuery(query: string, ...fields: (string | null | undefined)[]): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((field) => field?.toLowerCase().includes(q));
}
