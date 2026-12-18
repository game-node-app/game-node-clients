import { defineConfig } from "oxlint";
import {
  colorRuleOffOverrides,
  legacyColorOverrides,
} from "@repo/oxlint-config/hard-coded-colors.js";
import react from "@repo/oxlint-config/react.js";

export default defineConfig({
  ...react,
  overrides: [
    // Legacy baseline files stay `warn`; everything else is `error`. The off
    // entries go last so tests and theme definitions win.
    ...legacyColorOverrides("packages/ui"),
    ...colorRuleOffOverrides(),
  ],
});
