import {
  colorRuleOffOverrides,
  legacyColorOverrides,
} from "@repo/eslint-config/hard-coded-colors.js";
import next from "@repo/eslint-config/next.js";

export default [
  ...next,
  {
    files: ["**/*.{ts,tsx}"],
    rules: { "@next/next/no-img-element": "off" },
  },
  // Legacy baseline files stay `warn`; everything else is `error`. The off
  // entries go last so tests and theme definitions win.
  ...legacyColorOverrides("apps/web"),
  ...colorRuleOffOverrides(),
];
