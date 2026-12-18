import { defineConfig } from "oxlint";
import {
  colorRuleOffOverrides,
  legacyColorOverrides,
} from "@repo/oxlint-config/hard-coded-colors.js";
import next from "@repo/oxlint-config/next.js";

export default defineConfig({
  ...next,
  overrides: [
    { files: ["**/*.{ts,tsx}"], rules: { "nextjs/no-img-element": "off" } },
    // Legacy baseline files stay `warn`; everything else is `error`. The off
    // entries go last so tests and theme definitions win.
    ...legacyColorOverrides("apps/web"),
    ...colorRuleOffOverrides(),
  ],
});
