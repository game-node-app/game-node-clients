"use strict";

/**
 * Shared Oxlint configuration for the mobile app, shared packages and the
 * Next.js apps. Only TypeScript sources are linted; undefined names are the
 * type checker's job, so no globals are declared beyond the builtin env.
 *
 * JS plugins are resolved relative to the package config that spreads this
 * object (`apps/*` and `packages/*` are both two levels below the repo root).
 */
const base = {
  plugins: ["typescript", "react"],
  categories: { correctness: "off" },
  env: { builtin: true },
  settings: { react: { version: "19.3" } },
  options: { typeAware: true },
  jsPlugins: ["../../packages/config-oxlint/plugins/gamenode.js"],
  rules: {
    // Type-aware rules backed by oxlint-tsgolint (native TypeScript 7 engine).
    "typescript/no-floating-promises": "warn",
    "typescript/no-misused-promises": "warn",
    "typescript/await-thenable": "warn",
    "typescript/no-implied-eval": "warn",
    "typescript/no-for-in-array": "warn",
    "typescript/no-array-delete": "warn",
    "typescript/no-base-to-string": "warn",
    "typescript/restrict-template-expressions": "warn",
    "typescript/only-throw-error": "warn",
    "typescript/prefer-promise-reject-errors": "warn",
    "typescript/no-redundant-type-constituents": "warn",
    // React Hooks + React Compiler rules (the ESLint react-hooks recommended set).
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "error",
    "react/static-components": "error",
    "react/use-memo": "error",
    // These native Oxlint compiler rules flag existing UI code that the ESLint
    // plugin did not, so they stay warnings instead of blocking the lint.
    "react/preserve-manual-memoization": "warn",
    "react/incompatible-library": "warn",
    "react/immutability": "warn",
    "react/globals": "error",
    "react/refs": "warn",
    "react/set-state-in-effect": "warn",
    "react/error-boundaries": "error",
    "react/purity": "warn",
    "react/set-state-in-render": "error",
    "react/unsupported-syntax": "warn",
    "gamenode/no-hard-coded-colors": "error",
    "gamenode/no-unsafe-theme-pairs": "error",
  },
};

module.exports = { base };
