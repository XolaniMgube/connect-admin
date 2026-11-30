"use client";

import { useImageUrl } from "@/hooks/use-image-url";
import { cn } from "@/lib/utils";

interface ProjectCoverProps {
  imageId: string | null;
  imageAlt?: string;
  label: string;
  name: string;
  gradientFrom: string;
  gradientTo: string;
  size?: "thumb" | "card" | "hero";
  className?: string;
}

/** Project image, or the designed gradient fallback used on the website. */
export function ProjectCover({
  imageId,
  imageAlt = "",
  label,
  name,
  gradientFrom,
  gradientTo,
  size = "card",
  className,
}: ProjectCoverProps) {
  const { url, onError } = useImageUrl(imageId);

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ backgroundImage: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})` }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={imageAlt} onError={onError} className="absolute inset-0 size-full object-cover" />
      ) : (
        <GradientFallback label={label || name} size={size} gradientFrom={gradientFrom} gradientTo={gradientTo} />
      )}
    </div>
  );
}

/** Relative luminance (0–1) of a #RRGGBB colour. */
function luminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return 0;
  const channels = [0, 2, 4].map((i) => {
    const c = parseInt(match[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function GradientFallback({
  label,
  size,
  gradientFrom,
  gradientTo,
}: {
  label: string;
  size: "thumb" | "card" | "hero";
  gradientFrom: string;
  gradientTo: string;
}) {
  if (size === "thumb") return null;
  const light = (luminance(gradientFrom) + luminance(gradientTo)) / 2 > 0.45;
  return (
    <div aria-hidden className="absolute inset-0 flex items-center justify-center">
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: light
            ? "linear-gradient(rgb(0 0 0 / 0.5) 1px, transparent 1px), linear-gradient(90deg, rgb(0 0 0 / 0.5) 1px, transparent 1px)"
            : "linear-gradient(rgb(255 255 255 / 0.6) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.6) 1px, transparent 1px)",
          backgroundSize: size === "hero" ? "36px 36px" : "24px 24px",
          maskImage: "radial-gradient(ellipse at 70% 40%, black 10%, transparent 70%)",
        }}
      />
      <span
        className={cn(
          "relative truncate px-4 font-semibold uppercase",
          light ? "text-black/75" : "text-white/90",
          size === "card" && "text-sm tracking-[0.24em]",
          size === "hero" && "text-xl tracking-[0.3em]",
        )}
      >
        {label}
      </span>
    </div>
  );
}
