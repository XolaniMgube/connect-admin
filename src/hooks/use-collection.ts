"use client";

import { useSyncExternalStore } from "react";
import type { CollectionState, SupabaseCollection } from "@/lib/repositories/supabase-collection";
import type { BaseRecord } from "@/types/common";

/** Live collection state: `items` is null while loading or after an error. */
export function useCollectionState<T extends BaseRecord, TInput extends object>(
  repository: SupabaseCollection<T, TInput>,
): CollectionState<T> {
  return useSyncExternalStore(
    repository.subscribe,
    repository.getSnapshot,
    repository.getServerSnapshot,
  );
}

/** Live list of records. Null until loaded. */
export function useCollection<T extends BaseRecord, TInput extends object>(
  repository: SupabaseCollection<T, TInput>,
): T[] | null {
  return useCollectionState(repository).items;
}
