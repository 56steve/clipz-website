import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/links";

// Fixed dates, bumped when a page's content really changes. Reporting "now"
// on every request teaches Google to ignore <lastmod>.
const pages: {
  path: string;
  lastModified: string;
  changeFrequency: "weekly" | "monthly";
  priority: number;
}[] = [
  { path: "", lastModified: "2026-12-03", changeFrequency: "weekly", priority: 1.0 },
  { path: "/windows-clipboard-history", lastModified: "2026-12-03", changeFrequency: "monthly", priority: 0.8 },
  { path: "/changelog", lastModified: "2026-12-08", changeFrequency: "weekly", priority: 0.7 },
  { path: "/feedback", lastModified: "2026-11-20", changeFrequency: "monthly", priority: 0.4 },
  { path: "/privacy", lastModified: "2026-11-20", changeFrequency: "monthly", priority: 0.4 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, lastModified, changeFrequency, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
