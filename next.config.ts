import type { NextConfig } from "next";
import packageJson from "./package.json";

const nextConfig: NextConfig = {
  // App version from package.json, inlined at build time (bump it with `npm run release:*`).
  env: { NEXT_PUBLIC_APP_VERSION: packageJson.version },
  // Keep the dev badge away from the sidebar footer (app version).
  devIndicators: { position: "bottom-right" },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
