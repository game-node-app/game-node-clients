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
      // Babel React Compiler is only needed for production builds; skipping
      // it in Vitest and `vite dev` avoids running Babel over @repo/ui and
      // 400+ test files on every run.
      ...(isBuild ? [babel({ presets: [reactCompilerPreset()] })] : []),
    ],
    css: {
      postcss: "./postcss.config.js",
    },
    build: {
      // Capacitor 8 targets Android WebView (Play-updated Chromium) and iOS 14+.
      // Dropping `@vitejs/plugin-legacy` avoids a second full bundle/Terser pass
      // (~8 MB legacy chunk, ~5.5 GiB peak RAM, ~2 min build time).
      target: ["chrome87", "safari14", "firefox78"],
      // Keep esbuild CSS minification to preserve logical-property specificity.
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
