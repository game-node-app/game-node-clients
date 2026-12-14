const { execFileSync } = require("node:child_process");
const { appendFileSync } = require("node:fs");

const apps = ["web", "admin", "mobile"];
const bumpTypes = ["patch", "minor", "major"];

function git(cwd, ...args) {
  // shortcut: release tooling targets Unix CI, add Git discovery if Windows support is needed.
  return execFileSync("/usr/bin/git", args, { cwd, encoding: "utf8" }).trim();
}

function releasePlan(base, head = "HEAD", cwd = process.cwd()) {
  if (!base) throw new Error("Usage: bun run release:plan <base-ref> [head-ref]");
  [base, head] = [base, head].map((ref) => {
    if (
      typeof ref !== "string" ||
      !/^[a-zA-Z0-9][a-zA-Z0-9/_.@~^-]*$/.test(ref)
    )
      throw new Error(
        "Release refs must be ASCII Git names or ancestry expressions.",
      );
    return git(
      cwd,
      "rev-parse",
      "--verify",
      "--end-of-options",
      `${ref}^{commit}`,
    );
  });
  const files = git(
    cwd,
    "diff",
    "--no-renames",
    "--diff-filter=A",
    "--name-only",
    "-z",
    base,
    head,
    "--",
    ".changeset/",
  )
    .split("\0")
    .filter(
      (file) =>
        /^\.changeset\/[^/]+\.md$/.test(file) &&
        file !== ".changeset/README.md",
    );
  if (!files.length)
    throw new Error(
      "A new changeset is required. Use bun changeset, or bun changeset --empty to release nothing.",
    );

  const parse = require("@changesets/parse").default;
  const bumps = {};
  for (const file of files) {
    if (!git(cwd, "ls-tree", head, "--", file).startsWith("100644 blob ")) {
      throw new Error(`Changesets must be regular files: ${file}`);
    }
    const changeset = parse(git(cwd, "show", `${head}:${file}`));
    if (changeset.releases.length && !changeset.summary.trim()) {
      throw new Error(`A release summary is required: ${file}`);
    }
    for (const { name, type } of changeset.releases) {
      if (!apps.includes(name) || !bumpTypes.includes(type)) {
        throw new Error(
          `Explicit app releases only (web, admin, mobile), with patch/minor/major bumps: ${file}`,
        );
      }
      if (
        !bumps[name] ||
        bumpTypes.indexOf(type) > bumpTypes.indexOf(bumps[name])
      )
        bumps[name] = type;
    }
  }
  const selected = apps.filter((app) => bumps[app]);
  return {
    source: head,
    changesets: files,
    apps: selected,
    filters: [
      `--filter=...[${base}...${head}]`,
      ...selected.map((app) => `--filter=${app}...`),
    ],
    bumps,
    docker: selected.filter((app) => app !== "mobile"),
    mobile: selected.includes("mobile"),
  };
}

function validateDelivery(selected, env = process.env) {
  if (!Array.isArray(selected) || selected.some((app) => !apps.includes(app)))
    throw new Error("Invalid release app selection.");
  const required = [];
  if (selected.some((app) => app !== "mobile"))
    required.push(
      "DOCKER_USERNAME",
      "DOCKER_PASSWORD",
      "COOLIFY_URL",
      "COOLIFY_TOKEN",
      "CF_ACCESS_CLIENT_ID",
      "CF_ACCESS_CLIENT_SECRET",
    );
  for (const app of selected.filter((app) => app !== "mobile"))
    required.push(`COOLIFY_${app.toUpperCase()}_APP_UUID`);
  if (selected.includes("mobile"))
    required.push(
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
    );
  const missing = required.filter((key) => !env[key]?.trim());
  if (missing.length)
    throw new Error(`Missing delivery configuration: ${missing.join(", ")}`);
}

function output(values) {
  console.log(JSON.stringify(values, null, 2));
  if (process.env.GITHUB_OUTPUT) {
    for (const [key, value] of Object.entries(values)) {
      appendFileSync(
        process.env.GITHUB_OUTPUT,
        `${key}=${typeof value === "string" ? value : JSON.stringify(value)}\n`,
      );
    }
  }
}

if (require.main === module) {
  try {
    if (process.argv[2] === "--check-env")
      validateDelivery(JSON.parse(process.env.RELEASE_APPS));
    else output(releasePlan(process.argv[2], process.argv[3]));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { apps, git, releasePlan, output, validateDelivery };
