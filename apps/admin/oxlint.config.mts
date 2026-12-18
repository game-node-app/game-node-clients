import { defineConfig } from "oxlint";
import { colorRuleOffOverrides } from "@repo/oxlint-config/hard-coded-colors.js";
import next from "@repo/oxlint-config/next.js";

export default defineConfig({
  ...next,
  overrides: [
    {
      files: ["**/*.{ts,tsx}"],
      rules: {
        // Admin is pinned to the `gamenode` theme: colors only warn here.
        "gamenode/no-hard-coded-colors": "warn",
        "gamenode/no-unsafe-theme-pairs": "warn",
      },
    },
    ...colorRuleOffOverrides(),
  ],
});
