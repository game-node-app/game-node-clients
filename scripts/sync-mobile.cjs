const { execFileSync } = require("node:child_process");
const { existsSync, readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

// Capacitor resolves symlinks when writing Gradle settings. Keep these paths
// relative to workspace links so native fingerprints are stable across stores.
function normalizeCapacitorSettings(source) {
  return source.replace(
    /new File\('(?:[^']*\/)?node_modules\//g,
    "new File('../node_modules/",
  );
}

// The iOS `Package.swift` gets the same treatment: its plugin paths would
// otherwise name the store directory of the machine that ran the sync.
function normalizeCapacitorPackage(source) {
  return source.replace(
    /path: "(?:[^"]*\/)?node_modules\//g,
    'path: "../../../node_modules/',
  );
}

if (require.main === module) {
  const mobile = join(__dirname, "../apps/mobile");
  execFileSync("bunx", ["--bun", "cap", "sync", ...process.argv.slice(2)], {
    cwd: mobile,
    stdio: "inherit",
  });
  // `cap sync` without a platform rewrites both.
  for (const [file, normalize] of [
    ["android/capacitor.settings.gradle", normalizeCapacitorSettings],
    ["ios/App/CapApp-SPM/Package.swift", normalizeCapacitorPackage],
  ]) {
    const path = join(mobile, file);
    if (existsSync(path))
      writeFileSync(path, normalize(readFileSync(path, "utf8")));
  }
}

module.exports = { normalizeCapacitorPackage, normalizeCapacitorSettings };
