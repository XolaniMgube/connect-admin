"use client";

import { useSyncExternalStore } from "react";
import type { LocalCollection } from "@/lib/storage/local-collection";
import type { BaseRecord } from "@/types/common";

/** Live list of records. `items` is null until loaded in the browser. */
export function useCollection<T extends BaseRecord, TInput extends object>(
  repository: LocalCollection<T, TInput>,
): T[] | null {
  return useSyncExternalStore(
    repository.subscribe,
    repository.getSnapshot,
    repository.getServerSnapshot,
  );
}

/**
 * One record by id.
 * `undefined` while loading, `null` if it does not exist.
 */
export function useRecord<T extends BaseRecord, TInput extends object>(
  repository: LocalCollection<T, TInput>,
  id: string,
): T | null | undefined {
  const items = useCollection(repository);
  if (items === null) return undefined;
  return items.find((item) => item.id === id) ?? null;
}
