"use client";

import { useState } from "react";
import { imageStore } from "@/lib/storage/image-store";

/**
 * Public URL for a stored image path. Pass `onError` to the `<img>`:
 * if the file is missing, `url` becomes null and callers render their fallback.
 */
export function useImageUrl(path: string | null | undefined): { url: string | null; onError: () => void } {
  const [failed, setFailed] = useState<string | null>(null);
  const url = path && failed !== path ? imageStore.url(path) : null;
  return { url, onError: () => setFailed(path ?? null) };
}
