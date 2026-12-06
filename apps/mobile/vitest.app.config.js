import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.js";

/**
 * App tests run in CI shards; the theme suite is an always-on guard with its
 * own step (`pnpm --filter mobile test:theme`). Keeping the theme files out of
 * the shards avoids running the same 35 files twice.
 */
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      exclude: [
        "**/node_modules/**",
        "**/dist/**",
        "**/cypress/**",
        "**/.{idea,git,cache,output,temp}/**",
        "**/src/theme/**",
      ],
    },
  }),
);
