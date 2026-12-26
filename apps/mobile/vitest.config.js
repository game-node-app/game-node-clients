import { createRequire } from "node:module";
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.js";

const LOCATION_TESTS = "src/**/*.location.test.{ts,tsx}";

export default defineConfig((env) =>
  mergeConfig(
    viteConfig(env),
    defineConfig({
      resolve: {
        alias: {
          // One file instead of the ~6000 per-icon modules the app build needs.
          "@tabler/icons-react": createRequire(import.meta.url).resolve(
            "@tabler/icons-react",
          ),
        },
      },
      test: {
        // Screens pull in most of @repo/ui on their first render, which takes
        // seconds on a busy CI runner. A hung test still fails.
        testTimeout: 20_000,
        hookTimeout: 20_000,
        projects: [
          {
            extends: true,
            test: {
              name: "app",
              include: ["src/**/*.test.{ts,tsx}"],
              exclude: [LOCATION_TESTS],
              // Isolated per file like `threads`, but workers keep compiled
              // dependencies between files.
              pool: "vmThreads",
              // Cap parallelism and per-worker heap so the suite stays within a
              // few GB instead of spawning one ~1GB worker per CPU core.
              maxWorkers: 2,
              // Contexts are not always collected: recycle a worker that grows.
              vmMemoryLimit: "512MB",
            },
          },
          {
            // `window.location` cannot be replaced inside a VM context (nor in a
            // browser), so tests that stub it run in plain workers.
            extends: true,
            test: {
              name: "location",
              include: [LOCATION_TESTS],
              pool: "threads",
              maxWorkers: 2,
            },
          },
        ],
      },
    }),
  ),
);
