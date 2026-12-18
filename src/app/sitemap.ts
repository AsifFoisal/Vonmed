import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

/**
 * Public, indexable routes. Private areas (dashboards, checkout, profile,
 * payment results) are intentionally excluded and are also disallowed in
 * robots.ts.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    { path: "/doctors", changeFrequency: "daily", priority: 0.9 },
    { path: "/ai-assistant", changeFrequency: "monthly", priority: 0.7 },
    { path: "/about", changeFrequency: "monthly", priority: 0.6 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.6 },
  ];

  return routes.map(({ path, changeFrequency, priority }) => ({
    url: new URL(path, baseUrl).toString(),
    lastModified,
    changeFrequency,
    priority,
  }));
}
