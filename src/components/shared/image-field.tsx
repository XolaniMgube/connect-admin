"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useImageUrl } from "@/hooks/use-image-url";
import { imageStore, validateImageFile } from "@/lib/storage/image-store";
import { cn } from "@/lib/utils";

export type ImageDraft =
  | { kind: "none" }
  | { kind: "stored"; id: string }
  | { kind: "new"; file: File; url: string };

function releaseUrl(ref: React.RefObject<string | null>) {
  if (ref.current) URL.revokeObjectURL(ref.current);
  ref.current = null;
}

/**
 * Holds an image selection until the form is saved, so cancelled edits
 * never write to local storage.
 */
export function useImageDraft(initialId: string | null) {
  const [draft, setDraft] = useState<ImageDraft>(
    initialId ? { kind: "stored", id: initialId } : { kind: "none" },
  );
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    const ref = urlRef;
    return () => releaseUrl(ref);
  }, []);

  const select = useCallback((file: File) => {
    releaseUrl(urlRef);
    const url = URL.createObjectURL(file);
    urlRef.current = url;
    setDraft({ kind: "new", file, url });
  }, []);

  const clear = useCallback(() => {
    releaseUrl(urlRef);
    setDraft({ kind: "none" });
  }, []);

  const dirty =
    draft.kind === "new" ||
    (draft.kind === "none" ? initialId !== null : draft.id !== initialId);

  /** Stores a new file if needed and returns the image id to save on the record. */
  const persist = useCallback(async (): Promise<string | null> => {
    if (draft.kind === "new") return imageStore.put(draft.file, draft.file.name);
    if (draft.kind === "stored") return draft.id;
    return null;
  }, [draft]);

  return { draft, select, clear, dirty, persist };
}

/** Deletes the previous image after a record now points at a different one. */
export async function releaseReplacedImage(previousId: string | null, nextId: string | null) {
  if (previousId && previousId !== nextId) {
    await imageStore.remove(previousId).catch(() => undefined);
  }
}

interface ImageFieldProps {
  draft: ImageDraft;
  onSelect: (file: File) => void;
  onClear: () => void;
  /** Rendered when there is no image. */
  fallback?: React.ReactNode;
  aspect?: "video" | "square";
  label: string;
}

export function ImageField({ draft, onSelect, onClear, fallback, aspect = "video", label }: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const storedUrl = useImageUrl(draft.kind === "stored" ? draft.id : null);
  const previewUrl = draft.kind === "new" ? draft.url : storedUrl;
  const hasImage = draft.kind !== "none";

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const message = validateImageFile(file);
    setError(message);
    if (!message) onSelect(file);
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFile(event.dataTransfer.files[0]);
        }}
        className={cn(
          "relative overflow-hidden rounded-xl border bg-muted/60 transition-colors",
          aspect === "video" ? "aspect-[16/10]" : "aspect-square",
          dragging && "border-forest ring-3 ring-ring/30",
        )}
      >
        {previewUrl ? (
          // Local object URL: next/image optimisation does not apply.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt="" className="absolute inset-0 size-full object-cover" />
        ) : hasImage ? (
          <div className="absolute inset-0 animate-pulse bg-muted" />
        ) : fallback ? (
          <div className="absolute inset-0">{fallback}</div>
        ) : null}

        {!hasImage && (
          <button
            type="button"
            tabIndex={fallback ? -1 : undefined}
            aria-hidden={fallback ? true : undefined}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              fallback ? "bg-black/0 text-white/0 hover:bg-black/40 hover:text-white focus-visible:bg-black/40 focus-visible:text-white" : "text-muted-foreground hover:bg-accent/60",
            )}
          >
            <ImagePlus className="size-5" />
            <span className="font-medium">Upload {label.toLowerCase()}</span>
            <span className="text-xs opacity-80">or drop a file · JPEG, PNG, WebP · max 5 MB</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-label={`Upload ${label.toLowerCase()}`}
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        {hasImage ? (
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
              <RefreshCw />
              Replace
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => {
                setError(null);
                onClear();
              }}
            >
              <Trash2 />
              Remove
            </Button>
          </>
        ) : (
          fallback && (
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
              <ImagePlus />
              Upload image
            </Button>
          )
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
