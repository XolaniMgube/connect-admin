import { createId } from "@/lib/utils/id";

/**
 * Local image storage in IndexedDB. Demo only: images stay in this browser
 * and are not uploaded anywhere. Records store only the returned image id.
 */

const DB_NAME = "connect-admin";
const STORE = "images";
const DB_VERSION = 1;

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface StoredImage {
  id: string;
  blob: Blob;
  name: string;
  created_at: string;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("This browser does not support local image storage."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error("Could not open local image storage."));
    };
  });
  return dbPromise;
}

function run<R>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<R>): Promise<R> {
  return openDb().then(
    (db) =>
      new Promise<R>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = fn(tx.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("Local image storage failed."));
      }),
  );
}

/** Returns an error message, or null if the file is acceptable. */
export function validateImageFile(file: File): string | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Use a JPEG, PNG or WebP image.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image must be 5 MB or smaller.";
  }
  return null;
}

export const imageStore = {
  async put(blob: Blob, name = "image"): Promise<string> {
    const id = createId("img");
    const record: StoredImage = { id, blob, name, created_at: new Date().toISOString() };
    await run("readwrite", (store) => store.put(record));
    return id;
  },

  async get(id: string): Promise<Blob | null> {
    const record = (await run("readonly", (store) => store.get(id))) as StoredImage | undefined;
    return record?.blob ?? null;
  },

  async remove(id: string): Promise<void> {
    await run("readwrite", (store) => store.delete(id));
  },

  async duplicate(id: string): Promise<string | null> {
    const blob = await this.get(id);
    return blob ? this.put(blob) : null;
  },

  async clear(): Promise<void> {
    await run("readwrite", (store) => store.clear());
  },
};
