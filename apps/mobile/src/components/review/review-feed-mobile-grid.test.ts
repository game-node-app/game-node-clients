import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  resolve(
    process.cwd(),
    "../../packages/ui/src/components/review/feed/ReviewFeed.module.css",
  ),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "");

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Returns the body of an at-rule, matching braces so nested rules stay intact. */
function extractAtRuleBody(source: string, prelude: string): string {
  const match = new RegExp(`${escapeRegExp(prelude)}\\s*\\{`).exec(source);
  if (!match) {
    throw new Error(`Missing at-rule: ${prelude}`);
  }
  const openIndex = match.index + match[0].length - 1;
  let depth = 0;
  for (let index = openIndex; index < source.length; index += 1) {
    const char = source[index];
    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openIndex + 1, index);
      }
    }
  }
  throw new Error(`Unbalanced braces in at-rule: ${prelude}`);
}

/** Parses the declarations of a single selector rule inside an isolated block. */
function declarationsFor(block: string, selector: string): Map<string, string> {
  const rules = [
    ...block.matchAll(
      new RegExp(
        `(?:^|\\})\\s*${escapeRegExp(selector)}\\s*\\{([^{}]*)\\}`,
        "g",
      ),
    ),
  ];
  if (rules.length !== 1) {
    throw new Error(`Expected one ${selector} rule, found ${rules.length}`);
  }
  const body = rules[0]?.[1] ?? "";
  const declarations = new Map<string, string>();
  for (const part of body.split(";")) {
    const colon = part.indexOf(":");
    if (colon === -1) {
      continue;
    }
    const property = part.slice(0, colon).trim();
    const value = part.slice(colon + 1).trim().replace(/\s+/g, " ");
    if (property) {
      declarations.set(property, value);
    }
  }
  return declarations;
}

describe("ReviewFeed mobile web grid placement", () => {
  const mobileWebGrid = extractAtRuleBody(css, "@media (max-width: 767.98px)");

  it("turns the web review card into the two-column mobile grid", () => {
    const reviewMain = declarationsFor(
      mobileWebGrid,
      '.page[data-layout="web"] .reviewMain',
    );
    expect(reviewMain.get("display")).toBe("grid");
    expect(reviewMain.get("grid-template-columns")).toBe(
      "72px minmax(0, 1fr)",
    );
  });

  it("places the translation toggle full-width on row 5, before the actions", () => {
    const toggle = declarationsFor(
      mobileWebGrid,
      '.page[data-layout="web"] .reviewTranslationToggle',
    );
    expect(toggle.get("grid-column")).toBe("1 / -1");
    expect(toggle.get("grid-row")).toBe("5");
  });

  it("moves the like/comment actions to row 6, below the translation toggle", () => {
    const actions = declarationsFor(
      mobileWebGrid,
      '.page[data-layout="web"] .reviewActions',
    );
    expect(actions.get("grid-column")).toBe("1 / -1");
    expect(actions.get("grid-row")).toBe("6");
  });
});
