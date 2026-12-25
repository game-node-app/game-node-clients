// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderRichTextHtml } from "../../../../../packages/ui/src/components/general/editor/RichTextContent";

describe("renderRichTextHtml text art", () => {
  it("keeps art rows unwrapped and sizes them by the widest one", () => {
    const html = renderRichTextHtml(
      `<p>Obrigado!</p><p>${"⣿".repeat(40)}</p><p>${"⣿".repeat(20)}<br>${"⠛".repeat(10)}</p>`,
    );

    expect(html.match(/data-text-art/g)).toHaveLength(2);
    expect(html.match(/100cqi \/ 30\)/g)).toHaveLength(2);
    expect(html).toContain("<p>Obrigado!</p>");
  });
});
