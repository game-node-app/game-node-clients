import { colorRuleOffOverrides } from "@repo/eslint-config/hard-coded-colors.js";
import next from "@repo/eslint-config/next.js";

export default [
  ...next,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      // Admin is pinned to the `gamenode` theme: colors only warn here.
      "gamenode/no-hard-coded-colors": "warn",
      "gamenode/no-unsafe-theme-pairs": "warn",
    },
  },
  ...colorRuleOffOverrides(),
];
