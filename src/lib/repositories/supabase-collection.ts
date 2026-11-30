import type { PostgrestError } from "@supabase/supabase-js";
import type { BaseRecord } from "@/types/common";
import type { Repository } from "@/lib/repositories/types";
import { supabase } from "@/lib/supabase/client";
import { databaseMessage, OFFLINE_MESSAGE } from "@/lib/supabase/errors";

export interface CollectionState<T> {
  /** Null until the first load finishes. */
  items: T[] | null;
  /** Set when loading failed. */
  error: string | null;
}

interface SupabaseCollectionOptions<T> {
  table: string;
  /** Normalises a database row (e.g. nulls to empty strings). */
  fromRow?: (row: Record<string, unknown>) => T;
}

/** Refetch when the tab becomes visible again after this long. */
const STALE_AFTER_MS = 30_000;

const SERVER_STATE: CollectionState<never> = { items: null, error: null };

type Result<R> = { data: R | null; error: PostgrestError | null };

async function run<R>(query: PromiseLike<Result<R>>): Promise<R | null> {
  let result: Result<R>;
  try {
    result = await query;
  } catch {
    throw new Error(OFFLINE_MESSAGE);
  }
  if (result.error) throw new Error(databaseMessage(result.error));
  return result.data;
}

/**
 * A Supabase table exposed as an in-memory, subscribable collection.
 * Loads on first use, applies each write locally from the returned row,
 * and refreshes when the tab regains focus so other editors' changes show up.
 */
export class SupabaseCollection<T extends BaseRecord, TInput extends object>
  implements Repository<T, TInput>
{
  private state: CollectionState<T> = { items: null, error: null };
  private listeners = new Set<() => void>();
  private loading: Promise<void> | null = null;
  private loadedAt = 0;
  private visibilityListenerAttached = false;

  constructor(private readonly options: SupabaseCollectionOptions<T>) {}

  getSnapshot = (): CollectionState<T> => this.state;

  getServerSnapshot = (): CollectionState<T> => SERVER_STATE;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    this.attachVisibilityListener();
    if (this.state.items === null && !this.state.error) void this.load();
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Loads (or reloads) every row. Concurrent calls share one request. */
  load = (): Promise<void> => {
    this.loading ??= (async () => {
      try {
        const rows = await run(supabase().from(this.options.table).select("*"));
        this.loadedAt = Date.now();
        this.setState({ items: (rows ?? []).map((row) => this.fromRow(row)), error: null });
      } catch (error) {
        // Keep showing loaded data if a background refresh fails.
        if (this.state.items === null) this.setState({ items: null, error: (error as Error).message });
      } finally {
        this.loading = null;
      }
    })();
    return this.loading;
  };

  /** Clears an error and loads again. */
  retry = (): void => {
    this.setState({ items: null, error: null });
    void this.load();
  };

  /** Forget cached rows, e.g. after signing out. */
  clear(): void {
    this.loadedAt = 0;
    this.setState({ items: null, error: null });
  }

  async list(): Promise<T[]> {
    if (this.state.items === null) await this.load();
    return this.state.items ?? [];
  }

  async get(id: string): Promise<T | undefined> {
    return (await this.list()).find((item) => item.id === id);
  }

  async create(input: TInput): Promise<T> {
    const row = await run<Record<string, unknown>>(
      supabase().from(this.options.table).insert(input).select().single(),
    );
    if (!row) throw new Error("The record wasn’t saved. Try again.");
    const record = this.fromRow(row);
    this.setItems((items) => [...items, record]);
    return record;
  }

  async update(id: string, patch: Partial<TInput>): Promise<T> {
    const row = await run<Record<string, unknown>>(
      supabase()
        .from(this.options.table)
        .update(patch as Record<string, unknown>)
        .eq("id", id)
        .select()
        .maybeSingle(),
    );
    if (!row) {
      // RLS hides rows the user can't change, so "not found" covers both cases.
      void this.load();
      throw new Error("Record not found, or you don’t have permission to change it.");
    }
    const record = this.fromRow(row);
    this.setItems((items) => items.map((item) => (item.id === id ? record : item)));
    return record;
  }

  async remove(id: string): Promise<void> {
    const rows = await run(supabase().from(this.options.table).delete().eq("id", id).select("id"));
    if (!rows || rows.length === 0) {
      void this.load();
      throw new Error("Record not found, or you don’t have permission to delete it.");
    }
    this.setItems((items) => items.filter((item) => item.id !== id));
  }

  async archive(id: string): Promise<T> {
    return this.update(id, { archived_at: new Date().toISOString() } as unknown as Partial<TInput>);
  }

  async restore(id: string): Promise<T> {
    return this.update(id, { archived_at: null } as unknown as Partial<TInput>);
  }

  private fromRow(row: Record<string, unknown>): T {
    return this.options.fromRow ? this.options.fromRow(row) : (row as unknown as T);
  }

  private setItems(update: (items: T[]) => T[]): void {
    if (this.state.items === null) return;
    this.setState({ items: update(this.state.items), error: null });
  }

  private setState(next: CollectionState<T>): void {
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }

  private attachVisibilityListener(): void {
    if (this.visibilityListenerAttached || typeof document === "undefined") return;
    this.visibilityListenerAttached = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || this.listeners.size === 0) return;
      if (this.state.items !== null && Date.now() - this.loadedAt > STALE_AFTER_MS) void this.load();
    });
  }
}
