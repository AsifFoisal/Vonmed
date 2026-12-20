import type { Metadata } from "next";

interface PageMetadataInput {
  title: string;
  description: string;
  /** Same-origin path such as `/doctors`; resolved against metadataBase. */
  path?: string;
  /** Home page uses the full brand title without the `| Vonmed` suffix. */
  absoluteTitle?: boolean;
  /** Keep authenticated/transactional pages out of search indexes. */
  noIndex?: boolean;
}

/** Builds consistent per-page metadata with canonical + OpenGraph/Twitter tags. */
export function createPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const socialTitle = absoluteTitle ? title : `${title} | Vonmed`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(path ? { alternates: { canonical: path } } : {}),
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title: socialTitle,
      description,
      type: "website",
      ...(path ? { url: path } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
    },
  };
}
