import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import packageJson from "./package.json";

/**
 * Where the TaskPlus backend runs, e.g. http://192.168.0.104:3000 (set in .env.local).
 * The browser never calls it directly: /api/* is proxied through this server, so the
 * SameSite=Strict refresh cookie stays first-party (backend handoff §3).
 */
const backendUrl = process.env.BACKEND_URL?.replace(/\/+$/, "");

if (!backendUrl) {
  console.warn("[taskplus] BACKEND_URL is not set — /api requests will return 404. See .env.example.");
}

const nextConfig: NextConfig = {
  // App version from package.json, inlined at build time (bump it with `npm run release:*`).
  env: { NEXT_PUBLIC_APP_VERSION: packageJson.version },
  async rewrites() {
    return backendUrl ? [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }] : [];
  },
  // Keep the dev badge away from the sidebar footer (app version).
  devIndicators: { position: "bottom-right" },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Panel pages render only after the client-side session check (see app/(panel)/layout.tsx),
    // so they cannot be prerendered for instant-navigation checks. Validate only segments
    // that opt in with `export const instant = true`.
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/shared/i18n/request.ts");

export default withNextIntl(nextConfig);
