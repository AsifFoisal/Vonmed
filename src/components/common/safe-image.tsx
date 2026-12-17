"use client";

import * as React from "react";
import Image, { type ImageProps } from "next/image";

type SafeImageProps = Omit<ImageProps, "src" | "alt"> & {
  src?: string | null;
  alt: string;
};

/**
 * next/image wrapper that tolerates empty or broken third-party URLs
 * (ImgBB, Google avatars, API-hosted assets) by rendering nothing instead of
 * a broken-image glyph. All images are unoptimized so any returned host works.
 */
export function SafeImage({ src, alt, onError, unoptimized: _unoptimized, ...props }: SafeImageProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const clean = typeof src === "string" ? src.trim() : "";
  void _unoptimized;

  if (!clean || failedSrc === clean) return null;

  return (
    <Image
      key={clean}
      src={clean}
      alt={alt}
      unoptimized
      onError={(event) => {
        setFailedSrc(clean);
        onError?.(event);
      }}
      {...props}
    />
  );
}
