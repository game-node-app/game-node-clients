"use strict";

/** Flat ESLint config for the mobile app and the shared packages. */

const js = require("@eslint/js");
const react = require("eslint-plugin-react");
const tseslint = require("typescript-eslint");

const { base, forTypeScript } = require("./base");

module.exports = forTypeScript([
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...base,
  { rules: react.configs.flat.recommended.rules },
  { rules: react.configs.flat["jsx-runtime"].rules },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
      "react/prop-types": "off",
      "prettier/prettier": ["warn", { endOfLine: "auto" }],
    },
  },
]);
