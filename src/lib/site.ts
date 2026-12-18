/**
 * Canonical origin of the deployed site. `NEXT_PUBLIC_SITE_URL` is optional;
 * fall back to localhost so metadata routes never throw on malformed values.
 */
export function getSiteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  try {
    return new URL(configured || "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}
