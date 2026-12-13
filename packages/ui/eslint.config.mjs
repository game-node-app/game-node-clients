import {
  colorRuleOffOverrides,
  legacyColorOverrides,
} from "@repo/eslint-config/hard-coded-colors.js";
import react from "@repo/eslint-config/react.js";

export default [
  ...react,
  // Legacy baseline files stay `warn`; everything else is `error`. The off
  // entries go last so tests and theme definitions win.
  ...legacyColorOverrides("packages/ui"),
  ...colorRuleOffOverrides(),
];
