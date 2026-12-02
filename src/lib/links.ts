/**
 * Canonical origin of this site. clipz.online redirects to www.clipz.online on
 * Vercel, so the www host is the one that actually serves pages and is the one
 * search engines should index. Override with NEXT_PUBLIC_SITE_URL if the
 * primary domain ever changes.
 */
export const SITE_URL: string = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.clipz.online"
).replace(/\/+$/, "");

/** Old default host. Still serves the site, so it is 301-redirected to SITE_URL. */
export const LEGACY_HOST = "clippz.vercel.app";

/** Latest published desktop release shown across the site. */
export const APP_VERSION = "0.1.4";

export const STORE_URL = "https://apps.microsoft.com/detail/9n02k65s7rmw";
export const STORE_APP_URL = "ms-windows-store://pdp/?productid=9N02K65S7RMW";
export const GITHUB_URL = "https://github.com/56steve/clipz";
export const RELEASES_URL = `${GITHUB_URL}/releases/latest`;
export const BUG_REPORT_URL = `${GITHUB_URL}/issues/new?title=${encodeURIComponent("Bug: ")}`;
export const FEATURE_REQUEST_URL = `${GITHUB_URL}/issues/new?title=${encodeURIComponent("Feature request: ")}`;
export const FEEDBACK_PATH = "/feedback";
