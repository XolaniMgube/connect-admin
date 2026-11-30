import type { BaseRecord } from "@/types/common";

/**
 * Data-access contract used by page components.
 * Implemented by `SupabaseCollection`; swap the implementation without
 * changing page components, as long as it honours these methods.
 */
export interface Repository<T extends BaseRecord, TInput> {
  list(): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  create(input: TInput): Promise<T>;
  update(id: string, patch: Partial<TInput>): Promise<T>;
  remove(id: string): Promise<void>;
  archive(id: string): Promise<T>;
  restore(id: string): Promise<T>;
  /** Notifies when any record changes. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
}
