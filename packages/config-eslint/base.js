"use strict";

const { fixupPluginRules } = require("@eslint/compat");
const prettier = require("eslint-plugin-prettier/recommended");
const react = require("eslint-plugin-react");
const reactHooks = require("eslint-plugin-react-hooks");
const tseslint = require("typescript-eslint");

const gamenode = require("./plugins/gamenode");

/**
 * What every package shares: the parser, the plugins and the rules that do not
 * depend on the framework. Only TypeScript is linted; undefined names are the
 * type checker's job, so no globals are declared.
 */
const FILES = ["**/*.{ts,tsx}"];

/** Scopes flat config entries to TypeScript sources. */
function forTypeScript(entries) {
  return entries.map((entry) => ({ ...entry, files: entry.files ?? FILES }));
}

const base = [
  {
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    plugins: {
      "@typescript-eslint": tseslint.plugin,
      gamenode,
      // eslint-plugin-react still calls context methods that ESLint 10 removed.
      react: fixupPluginRules(react),
    },
    // Detecting the version also needs a removed context method.
    settings: { react: { version: "19.3" } },
  },
  prettier,
  reactHooks.configs.flat.recommended,
  {
    rules: {
      "react/prop-types": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "gamenode/no-hard-coded-colors": "error",
      "gamenode/no-unsafe-theme-pairs": "error",
    },
  },
];

module.exports = { base, forTypeScript };
