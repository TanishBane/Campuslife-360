"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface CampusImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
  priority?: boolean;
}

/**
 * Clean image wrapper with graceful fallback surface if the asset fails to load.
 */
export function CampusImage({
  src,
  alt,
  className,
  imgClassName,
  fallbackLabel,
  priority = false,
}: CampusImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[var(--bg-muted)]",
        className
      )}
    >
      {!failed ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 768px) 100vw, 40vw"
          priority={priority}
          onError={() => setFailed(true)}
          className={cn("object-cover", imgClassName)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[var(--bg-elevated)] px-2 text-center">
          {fallbackLabel && (
            <span className="font-display text-xs font-semibold text-[var(--text-secondary)]">
              {fallbackLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
