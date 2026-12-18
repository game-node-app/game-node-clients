"use strict";

module.exports = {
  meta: { name: "gamenode" },
  rules: {
    "no-hard-coded-colors": require("../rules/no-hard-coded-colors"),
    "no-unsafe-theme-pairs": require("../rules/no-unsafe-theme-pairs"),
  },
};
