"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { loaderFor } from "@/data/photoSets";

type Props = {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  focus?: string;
  fit?: "cover" | "contain";
  style?: CSSProperties;
  blurDataURL?: string;
};

/**
 * next/image with the pre-sized variant loader. The loader has to be created in
 * a client component: a function cannot be passed from a server component.
 */
export function PhotoImage({
  src,
  alt,
  sizes,
  priority,
  focus = "50% 50%",
  fit = "cover",
  style,
  blurDataURL,
}: Props) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loader={loaderFor(src)}
      placeholder={blurDataURL ? "blur" : "empty"}
      blurDataURL={blurDataURL}
      style={{ objectFit: fit, objectPosition: focus, ...style }}
    />
  );
}
