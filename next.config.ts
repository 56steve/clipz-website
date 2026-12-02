import type { NextConfig } from "next";
import { LEGACY_HOST, SITE_URL } from "./src/lib/links";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      // The old *.vercel.app host serves an identical copy of the site. Send
      // it (and every path) to the real domain so Google sees one site only.
      {
        source: "/:path*",
        has: [{ type: "host", value: LEGACY_HOST }],
        destination: `${SITE_URL}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
