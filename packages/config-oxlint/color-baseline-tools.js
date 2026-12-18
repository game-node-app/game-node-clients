"use strict";

/**
 * Counting and comparing `gamenode/no-hard-coded-colors` violations against
 * the legacy baseline (`color-baseline.json`). Used by `bin/colors.js`
 * (`bun run colors:check` / `bun run colors:baseline`).
 *
 * Counting is independent of the configured severity: the rule is forced on as
 * `error` with the same off patterns as the real configs (tests, theme
 * definitions, generated files), so the numbers equal "violations if the
 * file were not in the baseline". CSS files are counted with the CSS checker.
 * `theme-exempt` exemptions are honored by both.
 */

const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const { lintCssColors } = require("./css-colors");
const {
  BASELINE_FILE,
  COLOR_ENFORCED_PACKAGES,
  COLOR_RULE_OFF_PATTERNS,
  loadColorBaseline,
} = require("./hard-coded-colors");

const RULE_ID = "gamenode/no-hard-coded-colors";
const REPO_ROOT = path.resolve(__dirname, "../..");

function toPosix(value) {
  return value.split(path.sep).join("/");
}

/**
 * Counts violations per repo-relative file for the given packages. Packages
 * default to every enforced one (ui, web, mobile).
 */
let tempConfigCounter = 0;

function lintTypeScriptColorViolations({ cwd, repoRoot }) {
  const oxlintBin = path.join(
    path.dirname(require.resolve("oxlint/package.json")),
    "bin/oxlint",
  );
  const configPath = path.join(
    cwd,
    `.oxlint-color-count-${process.pid}-${Date.now()}-${tempConfigCounter++}.json`,
  );

  fs.writeFileSync(
    configPath,
    JSON.stringify({
      plugins: [],
      categories: { correctness: "off" },
      jsPlugins: [path.join(__dirname, "plugins/gamenode.js")],
      rules: { [RULE_ID]: "error" },
      overrides: [
        {
          files: [...COLOR_RULE_OFF_PATTERNS],
          rules: { [RULE_ID]: "off" },
        },
      ],
    }),
  );

  try {
    const result = spawnSync(
      process.execPath,
      [oxlintBin, "--config", configPath, "--format", "json", "src"],
      { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );

    if (result.error) throw result.error;

    let payload;
    try {
      payload = JSON.parse(result.stdout || "");
    } catch {
      throw new Error(
        `Oxlint did not return JSON (exit ${result.status}): ${result.stderr || result.stdout}`,
      );
    }

    const counts = {};

    for (const diagnostic of payload.diagnostics ?? []) {
      const code = diagnostic.code ?? "";
      if (code !== `${RULE_ID.replace("/", "(")})` && code !== RULE_ID) {
        continue;
      }

      const filename = path.isAbsolute(diagnostic.filename)
        ? diagnostic.filename
        : path.resolve(cwd, diagnostic.filename);
      const relFile = toPosix(path.relative(repoRoot, filename));
      counts[relFile] = (counts[relFile] ?? 0) + 1;
    }

    return counts;
  } finally {
    fs.rmSync(configPath, { force: true });
  }
}

async function countColorViolations({
  repoRoot = REPO_ROOT,
  packages = COLOR_ENFORCED_PACKAGES,
} = {}) {
  const counts = {};

  for (const pkg of packages) {
    const cwd = path.join(repoRoot, pkg);
    if (!fs.existsSync(path.join(cwd, "src"))) continue;

    const typeScriptCounts = lintTypeScriptColorViolations({ cwd, repoRoot });
    for (const [file, count] of Object.entries(typeScriptCounts)) {
      counts[file] = (counts[file] ?? 0) + count;
    }

    const css = lintCssColors({ cwd, roots: ["src"], repoRoot });

    for (const message of css.messages) {
      counts[message.file] = (counts[message.file] ?? 0) + 1;
    }
  }

  return sortCounts(counts);
}

function sortCounts(counts) {
  return Object.fromEntries(
    Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

/**
 * Compares current counts with the baseline.
 *  - `added`: files outside the baseline that have violations (fail);
 *  - `grown`: baseline files whose count increased (fail);
 *  - `shrunk`: baseline files with fewer (or no) violations (allowed).
 * `scope` limits the comparison to the baseline entries under the scanned
 * packages, so a per-package check does not report other packages as shrunk.
 */
function compareWithBaseline(
  counts,
  baseline,
  packages = COLOR_ENFORCED_PACKAGES,
) {
  const inScope = (file) => packages.some((pkg) => file.startsWith(`${pkg}/`));

  const added = [];
  const grown = [];
  const shrunk = [];

  for (const [file, count] of Object.entries(counts)) {
    if (!Object.prototype.hasOwnProperty.call(baseline, file)) {
      added.push({ file, count });
    } else if (count > baseline[file]) {
      grown.push({ file, count, baseline: baseline[file] });
    } else if (count < baseline[file]) {
      shrunk.push({ file, count, baseline: baseline[file] });
    }
  }

  for (const [file, baselineCount] of Object.entries(baseline)) {
    if (inScope(file) && !(file in counts)) {
      shrunk.push({ file, count: 0, baseline: baselineCount });
    }
  }

  return { added, grown, shrunk };
}

function writeBaseline(counts, file = BASELINE_FILE) {
  const payload = {
    _comment:
      "Generated by `bun run colors:baseline` (packages/config-oxlint/bin/colors.js). Do not edit by hand. Legacy files that still bypass the theme: they stay `warn` and may only shrink. Everything else is `error`.",
    files: sortCounts(counts),
  };

  fs.writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`);
}

module.exports = {
  REPO_ROOT,
  compareWithBaseline,
  countColorViolations,
  loadColorBaseline,
  writeBaseline,
};
