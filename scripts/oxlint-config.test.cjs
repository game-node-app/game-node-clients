const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const REPO_ROOT = path.resolve(__dirname, "..");
const OXLINT_BIN = path.join(
  path.dirname(require.resolve("oxlint/package.json")),
  "bin/oxlint",
);
const FIXTURE = path.join(
  REPO_ROOT,
  `packages/locales/src/.lint-fixture-${process.pid}.ts`,
);

function lint(code) {
  fs.writeFileSync(FIXTURE, code);
  try {
    const result = spawnSync(
      process.execPath,
      [
        OXLINT_BIN,
        "--config",
        "packages/locales/oxlint.config.mts",
        "--format",
        "json",
        path.relative(REPO_ROOT, FIXTURE),
      ],
      { cwd: REPO_ROOT, encoding: "utf8" },
    );
    if (result.error) throw result.error;

    return JSON.parse(result.stdout).diagnostics;
  } finally {
    fs.rmSync(FIXTURE, { force: true });
  }
}

test("TypeScript lint accepts signature parameters and still rejects unused values", () => {
  assert.deepEqual(
    lint("export type Translate = (language: string) => string;"),
    [],
  );

  const diagnostics = lint("const unused = 1; export const used = 2;");

  assert.ok(
    diagnostics.some(
      (diagnostic) =>
        diagnostic.severity === "error" &&
        diagnostic.code.includes("no-unused-vars"),
    ),
  );
});
