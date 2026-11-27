import type { BaseRecord } from "@/types/common";
import type { Repository } from "@/lib/repositories/types";
import { createId } from "@/lib/utils/id";

interface StoredPayload<T> {
  version: number;
  items: T[];
}

interface LocalCollectionOptions<T> {
  /** localStorage key. */
  key: string;
  /** Bump to invalidate incompatible stored data. */
  version: number;
  /** Used only when nothing has been stored yet. */
  seed: () => T[];
  idPrefix: string;
}

/**
 * Browser-local collection persisted in localStorage.
 * Text only: image blobs live in IndexedDB (see `image-store.ts`).
 */
export class LocalCollection<T extends BaseRecord, TInput extends object>
  implements Repository<T, TInput>
{
  private items: T[] | null = null;
  private listeners = new Set<() => void>();
  private storageListenerAttached = false;

  constructor(private readonly options: LocalCollectionOptions<T>) {}

  /** Synchronous snapshot for `useSyncExternalStore`. Null on the server. */
  getSnapshot = (): T[] | null => {
    if (typeof window === "undefined") return null;
    if (this.items === null) this.items = this.load();
    return this.items;
  };

  getServerSnapshot = (): T[] | null => null;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    this.attachStorageListener();
    return () => {
      this.listeners.delete(listener);
    };
  };

  async list(): Promise<T[]> {
    return this.getSnapshot() ?? [];
  }

  async get(id: string): Promise<T | undefined> {
    return this.getSnapshot()?.find((item) => item.id === id);
  }

  async create(input: TInput): Promise<T> {
    const now = new Date().toISOString();
    const record = {
      ...input,
      id: createId(this.options.idPrefix),
      created_at: now,
      updated_at: now,
    } as unknown as T;
    this.commit([...this.current(), record]);
    return record;
  }

  async update(id: string, patch: Partial<TInput>): Promise<T> {
    const existing = this.current().find((item) => item.id === id);
    if (!existing) throw new Error("Record not found. It may have been deleted.");
    const updated = { ...existing, ...patch, id, updated_at: new Date().toISOString() } as T;
    this.commit(this.current().map((item) => (item.id === id ? updated : item)));
    return updated;
  }

  async remove(id: string): Promise<void> {
    this.commit(this.current().filter((item) => item.id !== id));
  }

  async archive(id: string): Promise<T> {
    return this.update(id, { archived_at: new Date().toISOString() } as unknown as Partial<TInput>);
  }

  async restore(id: string): Promise<T> {
    return this.update(id, { archived_at: null } as unknown as Partial<TInput>);
  }

  /** Replace all data with the original seed. */
  reset(): void {
    this.commit(this.options.seed());
  }

  private current(): T[] {
    return this.getSnapshot() ?? [];
  }

  private load(): T[] {
    try {
      const raw = window.localStorage.getItem(this.options.key);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredPayload<T>;
        if (parsed.version === this.options.version && Array.isArray(parsed.items)) {
          return parsed.items;
        }
      }
    } catch {
      // Corrupt or inaccessible storage: fall back to seed data.
    }
    const seeded = this.options.seed();
    this.persist(seeded);
    return seeded;
  }

  private commit(next: T[]): void {
    this.persist(next);
    this.items = next;
    this.emit();
  }

  private persist(items: T[]): void {
    const payload: StoredPayload<T> = { version: this.options.version, items };
    try {
      window.localStorage.setItem(this.options.key, JSON.stringify(payload));
    } catch {
      throw new Error("Browser storage is full or unavailable. Changes were not saved.");
    }
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }

  /** Keep other open tabs in sync. */
  private attachStorageListener(): void {
    if (this.storageListenerAttached || typeof window === "undefined") return;
    this.storageListenerAttached = true;
    window.addEventListener("storage", (event) => {
      if (event.key !== this.options.key) return;
      this.items = null;
      this.emit();
    });
  }
}
