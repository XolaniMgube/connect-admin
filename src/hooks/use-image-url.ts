"use client";

import { useEffect, useState } from "react";
import { imageStore } from "@/lib/storage/image-store";

interface ImageUrlState {
  id: string | null;
  url: string | null;
}

/**
 * Resolves a locally stored image id to an object URL.
 * The URL is revoked when the id changes or the component unmounts.
 */
export function useImageUrl(id: string | null | undefined): string | null {
  const [state, setState] = useState<ImageUrlState>({ id: null, url: null });

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    let url: string | null = null;
    imageStore
      .get(id)
      .then((blob) => {
        if (cancelled || !blob) return;
        url = URL.createObjectURL(blob);
        setState({ id, url });
      })
      .catch(() => {
        // Missing image: callers render their fallback.
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  return id && state.id === id ? state.url : null;
}
