// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import {
  POST_EDITOR_EXTENSIONS,
  RichTextContent,
  renderRichTextHtml,
} from "@repo/ui";

afterEach(cleanup);

const POST_HTML = [
  "<p>Found this easter egg</p>",
  '<p><img src="https://cdn.example.com/shot.png" alt="screenshot" onerror="alert(1)"></p>',
  "<script>alert(1)</script>",
].join("");

describe("RichTextContent with the post editor extensions", () => {
  it("keeps a post image and still drops scripts and event handlers", () => {
    const { container } = render(
      <RichTextContent
        content={POST_HTML}
        extensions={POST_EDITOR_EXTENSIONS}
      />,
    );

    const image = container.querySelector(".tiptap img");

    expect(image).not.toBeNull();
    expect(image?.getAttribute("src")).toBe(
      "https://cdn.example.com/shot.png",
    );
    expect(image?.getAttribute("onerror")).toBeNull();
    expect(image?.getAttribute("alt")).toBe("screenshot");
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain("Found this easter egg");
  });

  it("still drops the image without the extensions prop", () => {
    const { container } = render(<RichTextContent content={POST_HTML} />);

    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("Found this easter egg");
  });

  it("drops javascript: links and unknown tags from post HTML", () => {
    const html = renderRichTextHtml(
      '<p><a href="javascript:alert(1)">click</a><iframe src="https://evil.example"></iframe></p>',
      POST_EDITOR_EXTENSIONS,
    );

    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<iframe");
    expect(html).toContain("click");
  });

  it("renders post images through renderRichTextHtml", () => {
    const html = renderRichTextHtml(POST_HTML, POST_EDITOR_EXTENSIONS);

    expect(html).toContain("<img");
    expect(html).toContain("https://cdn.example.com/shot.png");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<script");
  });
});
