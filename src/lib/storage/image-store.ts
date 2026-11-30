import { supabase } from "@/lib/supabase/client";
import { OFFLINE_MESSAGE, storageMessage } from "@/lib/supabase/errors";

/**
 * Images in the public Supabase Storage bucket `content-images`.
 * Records store the object path (e.g. `portfolio/<uuid>.webp`). Paths are
 * never reused, so a replaced image never shows a stale cached copy.
 */

export const IMAGE_BUCKET = "content-images";
export type ImageFolder = "portfolio" | "team" | "services";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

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

function newPath(folder: string, extension: string): string {
  return `${folder}/${crypto.randomUUID()}.${extension}`;
}

function bucket() {
  return supabase().storage.from(IMAGE_BUCKET);
}

export const imageStore = {
  /** Uploads a file and returns its object path. */
  async put(file: File, folder: ImageFolder): Promise<string> {
    const message = validateImageFile(file);
    if (message) throw new Error(message);
    const path = newPath(folder, EXTENSIONS[file.type] ?? "img");
    let result;
    try {
      result = await bucket().upload(path, file, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });
    } catch {
      throw new Error(OFFLINE_MESSAGE);
    }
    if (result.error) throw new Error(storageMessage(result.error));
    return path;
  },

  /** Public URL for an object path. */
  url(path: string): string {
    return bucket().getPublicUrl(path).data.publicUrl;
  },

  async remove(path: string): Promise<void> {
    const { error } = await bucket().remove([path]);
    if (error) throw new Error(storageMessage(error));
  },

  /** Copies an object to a new path, e.g. when duplicating a record. */
  async duplicate(path: string): Promise<string | null> {
    const [folder] = path.split("/");
    const extension = path.split(".").pop() ?? "img";
    const target = newPath(folder || "portfolio", extension);
    const { error } = await bucket().copy(path, target);
    return error ? null : target;
  },
};
