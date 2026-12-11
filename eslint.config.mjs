import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/*
 * Feature-Sliced Design import boundaries for the "_app" / "_pages" layers,
 * which Steiger does not recognise yet (see steiger.config.mjs).
 * Layer order: _app → _pages → widgets → features → entities → shared.
 */
const pagesPublicApi = {
  group: ["@/_pages/*/**"],
  message: "Import a page slice only through its public API: @/_pages/<slice>.",
};
const fsdLayer = (layer) => [`@/${layer}`, `@/${layer}/**`];
const noUpwardImports = (layers, from) => ({
  group: layers.flatMap(fsdLayer),
  message: `FSD: ${from} may only import from layers below it.`,
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/**", "src/_app/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [pagesPublicApi] }] },
  },
  {
    files: ["src/_pages/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            noUpwardImports(["_app"], "_pages"),
            {
              group: fsdLayer("_pages"),
              message:
                "FSD: page slices must not import each other. Use relative imports inside a slice; move shared code down a layer.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/widgets/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [noUpwardImports(["_app", "_pages"], "widgets")] },
      ],
    },
  },
  {
    files: ["src/shared/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            noUpwardImports(["_app", "_pages", "widgets", "features", "entities"], "shared"),
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".claude/**"]),
]);

export default eslintConfig;
