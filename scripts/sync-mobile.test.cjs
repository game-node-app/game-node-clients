const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  normalizeCapacitorPackage,
  normalizeCapacitorSettings,
} = require("./sync-mobile.cjs");

test("native plugin paths stay identical across local, global and CI stores", () => {
  const paths = [
    "../../../node_modules/@capacitor/app/android",
    "../../../../../.local/share/pnpm/store/v10/links/@capacitor/app/8.1.2/hash/node_modules/@capacitor/app/android",
    "../../../node_modules/.pnpm/@capacitor+app@8.1.2/node_modules/@capacitor/app/android",
    "../../../node_modules/.bun/@capacitor+app@8.1.2+b5a2b53cc337e8f4/node_modules/@capacitor/app/android",
  ];
  for (const path of paths) {
    const source = `project(':capacitor-app').projectDir = new File('${path}')\n`;
    const normalized = normalizeCapacitorSettings(source);
    assert.equal(
      normalized,
      "project(':capacitor-app').projectDir = new File('../node_modules/@capacitor/app/android')\n",
    );
    assert.equal(normalizeCapacitorSettings(normalized), normalized);
  }
  assert.equal(
    normalizeCapacitorSettings("include ':capacitor-app'\n"),
    "include ':capacitor-app'\n",
  );
});

test("iOS plugin paths stay identical across stores", () => {
  const paths = [
    "../../../node_modules/@capacitor/app",
    "../../../../../node_modules/.pnpm/@capacitor+app@8.1.2/node_modules/@capacitor/app",
    "../../../../../node_modules/.bun/@capacitor+app@8.1.2+6ab6186627aac117/node_modules/@capacitor/app",
  ];
  for (const path of paths) {
    const source = `.package(name: "CapacitorApp", path: "${path}"),\n`;
    const normalized = normalizeCapacitorPackage(source);
    assert.equal(
      normalized,
      '.package(name: "CapacitorApp", path: "../../../node_modules/@capacitor/app"),\n',
    );
    assert.equal(normalizeCapacitorPackage(normalized), normalized);
  }
});
