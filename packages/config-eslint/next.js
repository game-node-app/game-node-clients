"use strict";

/** Flat ESLint config for the Next.js apps. */

const next = require("@next/eslint-plugin-next");

const { base, forTypeScript } = require("./base");

module.exports = forTypeScript([
  ...base,
  next.configs.recommended,
  {
    rules: {
      "react/no-unescaped-entities": "warn",
      "@typescript-eslint/ban-ts-comment": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "prettier/prettier": "off",
    },
  },
]);
