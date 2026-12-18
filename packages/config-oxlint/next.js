"use strict";

/** Oxlint config for the Next.js apps. */

const { base } = require("./base");

// @next/eslint-plugin-next recommended (the one unimplemented rule,
// no-location-assign-relative-destination, is omitted).
const nextRecommended = {
  "nextjs/google-font-display": "warn",
  "nextjs/google-font-preconnect": "warn",
  "nextjs/next-script-for-ga": "warn",
  "nextjs/no-async-client-component": "warn",
  "nextjs/no-before-interactive-script-outside-document": "warn",
  "nextjs/no-css-tags": "warn",
  "nextjs/no-head-element": "warn",
  "nextjs/no-html-link-for-pages": "warn",
  "nextjs/no-img-element": "warn",
  "nextjs/no-page-custom-font": "warn",
  "nextjs/no-styled-jsx-in-document": "warn",
  "nextjs/no-sync-scripts": "warn",
  "nextjs/no-title-in-document-head": "warn",
  "nextjs/no-typos": "warn",
  "nextjs/no-unwanted-polyfillio": "warn",
  "nextjs/inline-script-id": "error",
  "nextjs/no-assign-module-variable": "error",
  "nextjs/no-document-import-in-page": "error",
  "nextjs/no-duplicate-head": "error",
  "nextjs/no-head-import-in-document": "error",
  "nextjs/no-script-component-in-head": "error",
};

module.exports = {
  ...base,
  plugins: [...base.plugins, "nextjs"],
  rules: {
    ...base.rules,
    ...nextRecommended,
    "react/no-unescaped-entities": "warn",
    "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    "typescript/ban-ts-comment": "warn",
    "typescript/no-explicit-any": "warn",
  },
};
