const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  rmSync,
  symlinkSync,
  chmodSync,
} = require("node:fs");
const { tmpdir } = require("node:os");
const { dirname, join, resolve } = require("node:path");
const { test } = require("node:test");
const {
  apps,
  git,
  releasePlan,
  validateDelivery,
} = require("./release-plan.cjs");
const { prepareRelease, assertCurrent } = require("./prepare-release.cjs");

const root = resolve(__dirname, "..");

test("release jobs reuse the checks dependency cache and install on a miss", () => {
  const { jobs } = require("yaml").parse(
    readFileSync(join(root, ".github/workflows/ci.yml"), "utf8"),
  );
  const mobile = require("yaml").parse(
    readFileSync(join(root, ".github/workflows/release-mobile.yml"), "utf8"),
  );
  const sourceHash =
    "${{ hashFiles('pnpm-lock.yaml', 'package.json', 'apps/*/package.json', 'packages/*/package.json', 'pnpm-workspace.yaml', '.npmrc') }}";
  const core = jobs["checks-core"];
  assert.ok(
    core.steps
      .find((step) => step.id === "plan")
      .run.includes(`echo "dependency-hash=${sourceHash}" >> "$GITHUB_OUTPUT"`),
  );
  assert.equal(
    core.outputs["dependency-hash"],
    "${{ steps.plan.outputs.dependency-hash }}",
  );
  assert.deepEqual(jobs.checks.needs, ["checks-core", "mobile-tests"]);
  for (const output of ["apps", "docker", "mobile", "dependency-hash"]) {
    assert.equal(
      jobs.checks.outputs[output],
      `\${{ steps.relay.outputs.${output} }}`,
    );
  }
  assert.equal(
    jobs.mobile.with["dependency-hash"],
    "${{ needs.checks.outputs.dependency-hash }}",
  );
  assert.equal(
    mobile.on.workflow_call.inputs["dependency-hash"].required,
    true,
  );
  const cacheJobs = [
    core,
    jobs["mobile-tests"],
    jobs.prepare,
    mobile.jobs.deliver,
  ];
  const caches = cacheJobs.map(({ steps }) => {
    const cache = steps.find((step) => step.id === "dependencies");
    const install = steps.find((step) => step.run?.startsWith("pnpm install"));
    assert.ok(steps.indexOf(cache) < steps.indexOf(install));
    assert.equal(install.if, "steps.dependencies.outputs.cache-hit != 'true'");
    assert.match(install.run, /--frozen-lockfile --ignore-scripts/);
    assert.equal(cache.with["restore-keys"], undefined);
    const key = cache.with.key.replace(
      "${{ inputs.dependency-hash }}",
      sourceHash,
    );
    for (const input of [
      "runner.os",
      "runner.arch",
      "steps.node.outputs.node-version",
      "pnpm-lock.yaml",
      "package.json",
      "apps/*/package.json",
      "packages/*/package.json",
      "pnpm-workspace.yaml",
      ".npmrc",
    ])
      assert.ok(key.includes(input), input);
    for (const workspace of [
      "node_modules",
      "apps/*/node_modules",
      "packages/*/node_modules",
    ])
      assert.ok(cache.with.path.split("\n").includes(workspace), workspace);
    return { ...cache.with, key };
  });
  assert.deepEqual(caches[0], caches[1]);
  assert.deepEqual(caches[0], caches[2]);
  assert.deepEqual(caches[0], caches[3]);
});

test("mobile delivery requires signing, R2 and Play configuration before release reservation", () => {
  const keys = [
    "RELEASE_KEYSTORE",
    "RELEASE_KEYSTORE_PASS",
    "RELEASE_KEYSTORE_KEY_ALIAS",
    "RELEASE_KEYSTORE_KEY_PASS",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_ACCOUNT_ID",
    "R2_BUCKET",
    "LIVE_UPDATE_PUBLIC_URL",
    "PLAY_SERVICE_ACCOUNT_JSON",
  ];
  const env = Object.fromEntries(keys.map((key) => [key, "configured"]));
  validateDelivery(["mobile"], env);
  validateDelivery([], {});
  for (const key of keys) {
    assert.throws(
      () => validateDelivery(["mobile"], { ...env, [key]: " " }),
      new RegExp(key),
    );
  }
  const workflow = readFileSync(join(root, ".github/workflows/ci.yml"), "utf8");
  for (const key of keys) {
    assert.ok(workflow.includes(`${key}: \${{ secrets.${key} }}`), key);
    assert.ok(
      readFileSync(join(root, "docs/releases.md"), "utf8").includes(key),
      key,
    );
  }
});

test("OTA workflow packages root assets and never publishes a manifest after a failed bundle upload", (t) => {
  for (const tool of ["zip", "unzip", "jq"]) {
    if (spawnSync(tool, ["--version"]).error?.code === "ENOENT")
      return t.skip(`Requires ${tool}; the GitHub runner includes it`);
  }
  const { cwd } = fixture(t);
  const workflow = require("yaml").parse(
    readFileSync(join(root, ".github/workflows/release-mobile.yml"), "utf8"),
  );
  const step = workflow.jobs.deliver.steps.find(
    (step) => step.name === "Publish compatible live update",
  );
  const check = workflow.jobs.deliver.steps.find(
    (step) => step.name === "Check native shell against Google Play",
  );
  const play = workflow.jobs.deliver.steps.find(
    (step) => step.name === "Publish native changes to Google Play production",
  );
  assert.equal(
    check.env.NATIVE_FINGERPRINT,
    `\${{ steps.${step.id}.outputs.fingerprint }}`,
  );
  assert.match(check.run, /--check "\$NATIVE_FINGERPRINT"/);
  assert.equal(
    play.env.NATIVE_FINGERPRINT,
    `\${{ steps.${step.id}.outputs.fingerprint }}`,
  );
  assert.match(play.run, /"\$NATIVE_FINGERPRINT"/);
  for (const name of [
    "Set up Java for the signed build",
    "Decode Android signing key",
    "Build signed artifacts",
    "Publish native changes to Google Play production",
  ]) {
    const gated = workflow.jobs.deliver.steps.find(
      (step) => step.name === name,
    );
    assert.equal(gated.if, "steps.native.outputs.publish == 'true'", name);
  }
  const upload = workflow.jobs.deliver.steps.find((step) =>
    step.uses?.startsWith("actions/upload-artifact"),
  );
  assert.equal(upload.if, "steps.native.outputs.publish == 'true'");
  const release = workflow.jobs.deliver.steps.find(
    (step) => step.name === "Publish GitHub release",
  );
  assert.match(release.run, /NATIVE_PUBLISH/);
  assert.match(release.run, /github-release\.cjs mobile "\$\{assets\[@\]\}"/);
  write(
    cwd,
    "scripts/native-fingerprint.cjs",
    readFileSync(join(root, "scripts/native-fingerprint.cjs"), "utf8"),
  );
  write(cwd, "apps/mobile/capacitor.config.ts", "export default {};\n");
  write(cwd, "apps/mobile/dist/index.html", "<html>App</html>");
  write(cwd, "apps/mobile/dist/assets/app.js", "// App\n");
  write(
    cwd,
    "bin/aws",
    `#!/usr/bin/env node
const fs = require("node:fs");
const args = process.argv.slice(2);
fs.appendFileSync(process.env.OTA_TEST_LOG, JSON.stringify(args) + "\\n");
if (process.env.OTA_TEST_FAIL && args[3].endsWith(".zip")) process.exit(1);
`,
  );
  chmodSync(join(cwd, "bin/aws"), 0o755);
  const temporary = join(cwd, "temporary");
  mkdirSync(temporary);
  const log = join(cwd, "uploads.jsonl");
  const env = {
    ...process.env,
    PATH: `${join(cwd, "bin")}:${process.env.PATH}`,
    RUNNER_TEMP: temporary,
    GITHUB_OUTPUT: join(temporary, "github-output"),
    OTA_TEST_LOG: log,
    R2_ACCOUNT_ID: "account",
    R2_BUCKET: "bucket",
    LIVE_UPDATE_PUBLIC_URL: "https://updates.example.test/",
  };
  const run = (env) =>
    execFileSync("bash", ["-e", "-o", "pipefail", "-c", step.run], {
      cwd,
      env,
    });
  run(env);
  const calls = readFileSync(log, "utf8").trim().split("\n").map(JSON.parse);
  assert.equal(calls.length, 4);
  const match = readFileSync(env.GITHUB_OUTPUT, "utf8").match(
    /^fingerprint=([a-f0-9]{16})\n$/,
  );
  assert.ok(match);
  assert.ok(calls[0][3].startsWith(`s3://bucket/ota/${match[1]}/`));
  const manifest = JSON.parse(readFileSync(calls[1][2], "utf8"));
  const legacyManifest = JSON.parse(readFileSync(calls[3][2], "utf8"));
  assert.equal(
    legacyManifest.url,
    calls[2][3].replace("s3://bucket", "https://updates.example.test"),
  );
  assert.equal(legacyManifest.checksum, manifest.checksum);
  const zip = calls[0][2];
  assert.equal(
    manifest.checksum,
    require("node:crypto")
      .createHash("sha256")
      .update(readFileSync(zip))
      .digest("hex"),
  );
  assert.match(calls[0][3], /\/ota\/[a-f0-9]{16}\/1\.8\.12-[a-f0-9]+\.zip$/);
  assert.equal(
    manifest.url,
    calls[0][3].replace("s3://bucket", "https://updates.example.test"),
  );
  assert.equal(
    calls[1][3],
    calls[0][3].replace(`${manifest.bundleId}.zip`, "latest.json"),
  );
  assert.match(
    calls[2][3],
    /\/ota\/851b7306d93e4022\/1\.8\.12-[a-f0-9]+\.zip$/,
  );
  assert.equal(
    calls[3][3],
    calls[2][3].replace(`${manifest.bundleId}.zip`, "latest.json"),
  );
  assert.equal(calls[0].at(-1), "public, max-age=31536000, immutable");
  assert.equal(calls[1].at(-1), "no-cache");
  assert.ok(
    execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" })
      .split("\n")
      .includes("index.html"),
  );
  writeFileSync(log, "");
  assert.throws(() => run({ ...env, OTA_TEST_FAIL: "1" }));
  assert.equal(readFileSync(log, "utf8").trim().split("\n").length, 1);
});
function write(cwd, path, value) {
  mkdirSync(dirname(join(cwd, path)), { recursive: true });
  writeFileSync(
    join(cwd, path),
    typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`,
  );
}
function commit(cwd) {
  git(cwd, "add", ".");
  git(cwd, "commit", "-qm", "Fixture change");
  return git(cwd, "rev-parse", "HEAD");
}
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "client-release-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  git(cwd, "init", "-qb", "main");
  git(cwd, "config", "user.name", "Release test");
  git(cwd, "config", "user.email", "release@example.test");
  write(cwd, ".gitignore", "node_modules\n.release.json\n");
  write(cwd, "package.json", {
    name: "release-fixture",
    private: true,
    workspaces: ["apps/*", "packages/*"],
  });
  for (const app of apps) {
    write(cwd, `apps/${app}/package.json`, {
      name: app,
      version: app === "mobile" ? "1.8.12" : "1.0.0",
      private: true,
      dependencies: { "@repo/ui": "workspace:*" },
    });
  }
  write(cwd, "packages/ui/package.json", {
    name: "@repo/ui",
    version: "0.0.0",
    private: true,
  });
  write(cwd, "apps/mobile/android/version.properties", "VERSION_CODE=61\n");
  write(
    cwd,
    "apps/mobile/ios/version.xcconfig",
    "MARKETING_VERSION = 1.8.12\nCURRENT_PROJECT_VERSION = 61\n",
  );
  write(
    cwd,
    ".changeset/config.json",
    readFileSync(join(root, ".changeset/config.json"), "utf8"),
  );
  write(cwd, ".changeset/README.md", "# Changesets\n");
  symlinkSync(join(root, "node_modules"), join(cwd, "node_modules"), "dir");
  return { cwd, base: commit(cwd) };
}
function declaration(cwd, id, targets, summary = "Release selected apps") {
  write(
    cwd,
    `.changeset/${id}.md`,
    `---\n${Object.entries(targets)
      .map(([app, bump]) => `"${app}": ${bump}\n`)
      .join("")}---\n\n${summary}\n`,
  );
}

test("missing, existing, and modified changesets do not authorize releases", (t) => {
  const { cwd, base } = fixture(t);
  write(cwd, "packages/ui/index.ts", "export const changed = true;\n");
  const head = commit(cwd);
  assert.throws(
    () => releasePlan(base, head, cwd),
    /new changeset is required/,
  );
  declaration(cwd, "old", { web: "patch" });
  const old = commit(cwd);
  declaration(cwd, "old", { mobile: "patch" });
  const modified = commit(cwd);
  assert.throws(
    () => releasePlan(old, modified, cwd),
    /new changeset is required/,
  );
});

test("shared changes only release explicitly selected mobile", (t) => {
  const { cwd, base } = fixture(t);
  write(cwd, "packages/ui/index.ts", "export const shared = true;\n");
  declaration(cwd, "mobile-only", { mobile: "minor" });
  const plan = releasePlan(base, commit(cwd), cwd);
  assert.deepEqual(plan.apps, ["mobile"]);
  assert.deepEqual(plan.docker, []);
  assert.equal(plan.mobile, true);
  assert.ok(plan.filters.includes("--filter=mobile..."));
  assert.ok(plan.filters[0].startsWith("--filter=...["));
});

test("release refs reject options, whitespace, and shell syntax", (t) => {
  const { cwd, base } = fixture(t);
  declaration(cwd, "ref-validation", { web: "patch" });
  commit(cwd);
  assert.deepEqual(releasePlan(base, "HEAD", cwd).apps, ["web"]);
  for (const ref of [
    "--help",
    "HEAD\n",
    "HEAD;touch marker",
    "$(touch marker)",
    "HEAD:path",
  ]) {
    assert.throws(() => releasePlan(ref, "HEAD", cwd), /Release refs/);
    assert.throws(() => releasePlan(base, ref, cwd), /Release refs/);
  }
});

test("empty changesets pass without selecting delivery jobs", (t) => {
  const { cwd, base } = fixture(t);
  declaration(cwd, "no-release", {}, "");
  const plan = releasePlan(base, commit(cwd), cwd);
  assert.deepEqual(plan.apps, []);
  assert.equal(prepareRelease(plan, cwd).ref, "");
  assert.equal(git(cwd, "tag", "--list"), "");
});

test("invalid names, bump types, summaries, and markdown fail closed", (t) => {
  for (const [name, targets, summary] of [
    ["internal", { "@repo/ui": "patch" }, "Shared change"],
    ["unknown", { backend: "minor" }, "Unknown app"],
    ["invalid-bump", { web: "banana" }, "Invalid bump"],
    ["empty-summary", { admin: "patch" }, ""],
  ]) {
    const { cwd, base } = fixture(t);
    declaration(cwd, name, targets, summary);
    assert.throws(() => releasePlan(base, commit(cwd), cwd));
  }
  const { cwd, base } = fixture(t);
  write(cwd, ".changeset/malformed.md", "Not a changeset");
  assert.throws(() => releasePlan(base, commit(cwd), cwd));
});

test("changeset symlinks cannot authorize releases", (t) => {
  const { cwd, base } = fixture(t);
  write(cwd, "outside.md", '---\n"web": patch\n---\nShip web\n');
  symlinkSync("../outside.md", join(cwd, ".changeset/link.md"));
  assert.throws(() => releasePlan(base, commit(cwd), cwd), /regular files/);
});

test("multiple declarations combine explicit apps and use the highest bump", (t) => {
  const { cwd, base } = fixture(t);
  declaration(cwd, "web", { web: "patch" });
  declaration(cwd, "admin-web", { web: "minor", admin: "patch" });
  const plan = releasePlan(base, commit(cwd), cwd);
  assert.deepEqual(plan.apps, ["web", "admin"]);
  assert.deepEqual(plan.bumps, { admin: "patch", web: "minor" });
  assert.equal(plan.mobile, false);
});

test("real Changesets snapshots retain independent versions, retry identity, and Android codes", (t) => {
  const { cwd, base } = fixture(t);
  declaration(cwd, "mobile-first", { mobile: "patch" });
  const firstSource = commit(cwd);
  const firstPlan = releasePlan(base, firstSource, cwd);
  const first = prepareRelease(firstPlan, cwd);
  const sourceManifest = JSON.parse(
    git(cwd, "show", `${firstSource}:apps/mobile/package.json`),
  );
  const releaseManifest = JSON.parse(
    readFileSync(join(cwd, "apps/mobile/package.json")),
  );
  // Cache reuse relies on release preparation changing versions without changing dependencies.
  assert.deepEqual(
    { ...releaseManifest, version: sourceManifest.version },
    sourceManifest,
  );
  const snapshot = git(cwd, "rev-parse", first.ref);
  assert.deepEqual(first.versions, { mobile: "1.8.13" });
  assert.equal(
    git(cwd, "show", `${first.ref}:apps/mobile/android/version.properties`),
    "VERSION_CODE=62",
  );
  assert.match(
    git(cwd, "show", `${first.ref}:apps/mobile/ios/version.xcconfig`),
    /MARKETING_VERSION = 1\.8\.13\nCURRENT_PROJECT_VERSION = 62$/,
  );
  assert.equal(git(cwd, "rev-parse", "main"), firstSource);
  assert.deepEqual(prepareRelease(firstPlan, cwd), first);
  assert.equal(git(cwd, "rev-parse", first.ref), snapshot);

  git(cwd, "checkout", "main");
  declaration(cwd, "web-second", { web: "minor" });
  const secondSource = commit(cwd);
  const second = prepareRelease(
    releasePlan(firstSource, secondSource, cwd),
    cwd,
  );
  assert.deepEqual(second.versions, { web: "1.1.0" });
  assert.equal(git(cwd, "tag", "--list", "mobile@*"), "mobile@1.8.13");

  git(cwd, "checkout", "main");
  declaration(cwd, "mobile-third", { mobile: "patch" });
  const thirdSource = commit(cwd);
  const third = prepareRelease(
    releasePlan(secondSource, thirdSource, cwd),
    cwd,
  );
  assert.deepEqual(third.versions, { mobile: "1.8.14" });
  assert.equal(
    git(cwd, "show", `${third.ref}:apps/mobile/android/version.properties`),
    "VERSION_CODE=63",
  );
  assert.match(
    git(cwd, "show", `${third.ref}:apps/mobile/CHANGELOG.md`),
    /1\.8\.13/,
  );
  assert.throws(() => prepareRelease(firstPlan, cwd), /stale deployment/);
});

test("GitHub outputs contain usable refs and JSON matrices", (t) => {
  const { cwd, base } = fixture(t);
  declaration(cwd, "web", { web: "patch" });
  const head = commit(cwd);
  const outputPath = join(tmpdir(), `release-output-${head}`);
  t.after(() => rmSync(outputPath, { force: true }));
  execFileSync(
    process.execPath,
    [join(root, "scripts/release-plan.cjs"), base, head],
    {
      cwd,
      env: { ...process.env, GITHUB_OUTPUT: outputPath },
    },
  );
  const output = readFileSync(outputPath, "utf8");
  assert.match(output, new RegExp(`source=${head}\\n`));
  assert.match(output, /docker=\["web"\]/);
});

test("publishes snapshot and selected app tags atomically without updating main", (t) => {
  const { cwd, base } = fixture(t);
  const remote = mkdtempSync(join(tmpdir(), "client-release-origin-"));
  t.after(() => rmSync(remote, { recursive: true, force: true }));
  git(remote, "init", "--bare", "-q");
  git(cwd, "remote", "add", "origin", remote);
  git(cwd, "push", "-q", "origin", "main");
  declaration(cwd, "web-admin", { web: "patch", admin: "minor" });
  const source = commit(cwd);
  const release = prepareRelease(releasePlan(base, source, cwd), cwd, true);
  assert.deepEqual(release.versions, { web: "1.0.1", admin: "1.1.0" });
  assert.equal(git(remote, "rev-parse", "refs/heads/main"), base);
  assert.equal(
    git(remote, "rev-parse", `refs/tags/${release.ref}`),
    git(remote, "rev-parse", "refs/tags/web@1.0.1"),
  );
  assert.equal(git(remote, "tag", "--list", "mobile@*"), "");

  git(cwd, "checkout", "main");
  declaration(cwd, "admin-next", { admin: "patch" });
  prepareRelease(releasePlan(source, commit(cwd), cwd), cwd);
  assert.doesNotThrow(() => assertCurrent(release, cwd, "web"));
  assert.throws(() => assertCurrent(release, cwd, "admin"), /stale deployment/);
});

test("changeset-only releases still select the app and dependencies for real Turbo checks", (t) => {
  const { cwd } = fixture(t);
  const manifest = JSON.parse(readFileSync(join(cwd, "package.json")));
  write(cwd, "package.json", { ...manifest, packageManager: "pnpm@10.34.9" });
  write(cwd, "pnpm-workspace.yaml", "packages:\n  - apps/*\n  - packages/*\n");
  write(
    cwd,
    "pnpm-lock.yaml",
    require("yaml").stringify({
      lockfileVersion: "9.0",
      importers: Object.fromEntries([
        [".", {}],
        ["packages/ui", {}],
        ...apps.map((app) => [
          `apps/${app}`,
          {
            dependencies: {
              "@repo/ui": {
                specifier: "workspace:*",
                version: "link:../../packages/ui",
              },
            },
          },
        ]),
      ]),
    }),
  );
  write(cwd, "turbo.json", {
    tasks: { build: { dependsOn: ["^build"] }, lint: {} },
  });
  for (const path of [
    ...apps.map((app) => `apps/${app}/package.json`),
    "packages/ui/package.json",
  ]) {
    const pkg = JSON.parse(readFileSync(join(cwd, path)));
    write(cwd, path, {
      ...pkg,
      scripts: { build: "node --version", lint: "node --version" },
    });
  }
  const base = commit(cwd);
  declaration(cwd, "mobile-release-only", { mobile: "patch" });
  const plan = releasePlan(base, commit(cwd), cwd);
  const taskPlan = JSON.parse(
    execFileSync(
      join(root, "node_modules/.bin/turbo"),
      ["run", "lint", "build", ...plan.filters, "--dry=json"],
      { cwd, encoding: "utf8" },
    ),
  );
  assert.ok(taskPlan.tasks.some((task) => task.taskId === "mobile#lint"));
  assert.ok(taskPlan.tasks.some((task) => task.taskId === "@repo/ui#lint"));
  assert.deepEqual(plan.docker, []);
});
