// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderRichTextHtml } from "../../../../../packages/ui/src/components/general/editor/RichTextContent";

describe("renderRichTextHtml", () => {
  it("preserves StarterKit formatting and safe links", () => {
    const html = renderRichTextHtml(
      '<p>Hello <strong>world</strong> and <em>friends</em>! <a href="https://gamenode.app">Visit</a></p><ul><li>One</li></ul>',
    );
    expect(html).toContain("<p>Hello <strong>world</strong> and <em>friends</em>!");
    expect(html).toContain('href="https://gamenode.app"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
    expect(html).toContain("<ul><li>One</li></ul>");
  });

  it("strips dangerous tags, event handlers, and javascript: URLs", () => {
    const html = renderRichTextHtml(
      '<p onclick="alert(1)">Safe</p><script>alert(2)</script><iframe src="https://evil.test"></iframe><a href="javascript:alert(3)">click</a><img src=x onerror=alert(4)>',
    );
    expect(html).toContain("<p>Safe</p>");
    expect(html).not.toContain("script");
    expect(html).not.toContain("alert");
    expect(html).not.toContain("iframe");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<img");
    expect(html).toContain("<a>click</a>");
  });

  it("unwraps unknown non-dangerous elements while keeping their text", () => {
    const html = renderRichTextHtml(
      '<div data-foo="bar"><span style="color:red">Inner</span></div>',
    );
    expect(html).toBe("Inner");
  });
});
