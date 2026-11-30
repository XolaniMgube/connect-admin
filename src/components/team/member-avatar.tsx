"use client";

import { useImageUrl } from "@/hooks/use-image-url";
import { initials } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

export function MemberAvatar({
  photoId,
  name,
  alt = "",
  className,
}: {
  photoId: string | null;
  name: string;
  alt?: string;
  className?: string;
}) {
  const { url, onError } = useImageUrl(photoId);
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-accent font-medium text-forest",
        className,
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} onError={onError} className="absolute inset-0 size-full object-cover" />
      ) : (
        <span aria-hidden>{initials(name) || "?"}</span>
      )}
    </span>
  );
}
