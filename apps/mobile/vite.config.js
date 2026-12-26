import legacy from "@vitejs/plugin-legacy";
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { createRequire } from "node:module";

const { nativeFingerprint } = createRequire(import.meta.url)(
  "../../scripts/native-fingerprint.cjs",
);

// https://vitejs.dev/config/
/** @type {import('vite').UserConfigFnObject} */
export default defineConfig(({ command }) => {
  const isBuild = command === "build";

  return {
    define: {
      __NATIVE_FINGERPRINT__: JSON.stringify(nativeFingerprint()),
    },
    plugins: [
      react(),
      // Babel React Compiler and legacy bundle transforms are only needed for
      // production builds; skipping them in Vitest and `vite dev` avoids
      // running Babel over @repo/ui and 400+ test files on every run.
      ...(isBuild
        ? [babel({ presets: [reactCompilerPreset()] }), legacy()]
        : []),
    ],
    css: {
      postcss: "./postcss.config.js",
    },
    build: {
      // Vite's default (Lightning CSS) rewrites logical properties for the legacy
      // targets into `:lang()` selector lists, which changes their specificity.
      cssMinify: "esbuild",
    },
    resolve: {
      tsconfigPaths: true,
      // packages/ui does not declare react, so it could resolve a second copy
      // from the workspace root. Two Reacts break the React Compiler runtime
      // (`useMemoCache` of null -> blank screen).
      dedupe: ["react", "react-dom"],
      alias: {
        // /esm/icons/index.mjs only exports the icons statically, so no separate chunks are created
        // This solves this nasty bug: https://github.com/tabler/tabler-icons/issues/1233
        "@tabler/icons-react": "@tabler/icons-react/dist/esm/icons/index.mjs",
      },
    },
  };
});
