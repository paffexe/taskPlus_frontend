import { defineConfig } from "steiger";
import fsd from "@feature-sliced/steiger-plugin";

export default defineConfig([
  ...fsd.configs.recommended,
  {
    // Next.js App Router projects prefix the FSD app/pages layers with "_" (fsd.how Next.js guide).
    // Steiger does not know these names yet; their import boundaries are enforced in eslint.config.mjs.
    rules: { "fsd/typo-in-layer-name": "off" },
  },
  {
    // "providers" is the conventional App-layer segment for React context providers.
    files: ["./src/_app/**"],
    rules: { "fsd/segments-by-purpose": "off" },
  },
]);
