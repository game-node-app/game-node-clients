import { type ComponentPropsWithoutRef, useSyncExternalStore } from "react";

// StarterKit tags allowed in review and comment rich text.
const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "s",
  "del",
  "strike",
  "u",
  "code",
  "pre",
  "blockquote",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "a",
]);

// Containers whose text content must never leak into rendered output.
const DROP_WITH_CONTENT_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
]);

const SAFE_LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);
const SAFE_IMAGE_PROTOCOLS = new Set(["http:", "https:"]);

// Box drawing, block elements and braille: the characters of "text art".
const ART_CHARS = /[\u2500-\u259F\u2800-\u28FF]/gu;
/** Approximate glyph width of those characters, in `em`. */
const ART_CHAR_WIDTH_EM = 0.75;

/**
 * Text art only reads right when its rows do not wrap, so those paragraphs keep
 * each row on one line and shrink to the width of a narrow screen.
 */
function fitTextArt(container: HTMLElement) {
  const blocks = Array.from(container.querySelectorAll("p")).filter((block) => {
    const text = block.textContent?.replace(/\s/g, "") ?? "";
    const artCount = text.match(ART_CHARS)?.length ?? 0;
    return artCount >= 10 && artCount > text.length * 0.6;
  });
  if (blocks.length === 0) return;

  // One size for every row, or rows in separate paragraphs would not line up.
  const columns = Math.max(
    ...blocks.flatMap((block) =>
      block.innerHTML
        .split("<br>")
        .map((row) => Array.from(row.replace(/<[^>]*>/g, "")).length),
    ),
  );
  for (const block of blocks) {
    block.setAttribute("data-text-art", "");
    block.setAttribute(
      "style",
      `white-space:pre;overflow-x:auto;margin:0;line-height:1.2;font-size:min(1em,calc(100cqi / ${columns * ART_CHAR_WIDTH_EM}))`,
    );
  }
}

function sanitizeUrl(
  raw: string | null,
  protocols: Set<string>,
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed, "https://gamenode.app");
    return protocols.has(parsed.protocol) ? trimmed : null;
  } catch {
    return null;
  }
}

function sanitizeNode(
  node: Node,
  outDoc: Document,
  allowImages: boolean,
): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return outDoc.createTextNode(node.textContent ?? "");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (DROP_WITH_CONTENT_TAGS.has(tag)) {
    return null;
  }
  if (tag === "img") {
    if (!allowImages) return null;
    const safeSrc = sanitizeUrl(el.getAttribute("src"), SAFE_IMAGE_PROTOCOLS);
    if (!safeSrc) return null;
    const cleanImg = outDoc.createElement("img");
    cleanImg.setAttribute("src", safeSrc);
    const alt = el.getAttribute("alt");
    if (alt !== null) cleanImg.setAttribute("alt", alt);
    const title = el.getAttribute("title");
    if (title !== null) cleanImg.setAttribute("title", title);
    cleanImg.setAttribute("loading", "lazy");
    cleanImg.setAttribute("decoding", "async");
    return cleanImg;
  }
  if (!ALLOWED_TAGS.has(tag)) {
    // Unwrap unknown elements while keeping their sanitized children (matches ProseMirror parsing).
    const frag = outDoc.createDocumentFragment();
    for (const child of Array.from(el.childNodes)) {
      const clean = sanitizeNode(child, outDoc, allowImages);
      if (clean) frag.appendChild(clean);
    }
    return frag;
  }

  const cleanEl = outDoc.createElement(tag);
  if (tag === "a") {
    const safeHref = sanitizeUrl(el.getAttribute("href"), SAFE_LINK_PROTOCOLS);
    if (safeHref) {
      cleanEl.setAttribute("href", safeHref);
      cleanEl.setAttribute("target", "_blank");
      cleanEl.setAttribute("rel", "noopener noreferrer nofollow");
    }
  }
  for (const child of Array.from(el.childNodes)) {
    const clean = sanitizeNode(child, outDoc, allowImages);
    if (clean) cleanEl.appendChild(clean);
  }
  return cleanEl;
}

/**
 * Review, comment, or post HTML reduced to what the editors allow, without
 * bundling `@tiptap/core` / ProseMirror (~350 KB raw) on read-only views.
 * Unknown tags are unwrapped, dangerous containers are dropped, and links only
 * keep safe `http:`/`https:`/`mailto:` URLs. `allowImages` keeps the `<img>` of
 * posts from before captures. Needs a DOM (browser only).
 */
export function renderRichTextHtml(
  content: string,
  allowImages = false,
): string {
  if (!content || typeof DOMParser === "undefined") return "";
  try {
    const parsed = new DOMParser().parseFromString(content, "text/html");
    const outDoc = document.implementation.createHTMLDocument("");
    const container = outDoc.createElement("div");
    for (const child of Array.from(parsed.body.childNodes)) {
      const clean = sanitizeNode(child, outDoc, allowImages);
      if (clean) container.appendChild(clean);
    }
    fitTextArt(container);
    return container.innerHTML;
  } catch (error) {
    console.error(error);
    return "";
  }
}

const subscribeNever = () => () => {};

interface RichTextContentProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "content" | "dangerouslySetInnerHTML"
  > {
  content: string | null | undefined;
  /** Keeps embedded images, which only old posts have. */
  allowImages?: boolean;
}

/**
 * Read-only review/comment text with the same markup as Tiptap's `EditorContent`.
 *
 * The server render and hydration leave it empty, as `immediatelyRender: false` did.
 */
export const RichTextContent = ({
  content,
  allowImages,
  ...others
}: RichTextContentProps) => {
  const isClient = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const html =
    isClient && content ? renderRichTextHtml(content, allowImages) : "";

  return (
    <div {...others}>
      <div
        // Tiptap injects `.ProseMirror` base styles only once an editor exists.
        // These utilities come after the `@layer tailwind` block that holds
        // `.tiptap * { all: revert }`, so they still constrain post images.
        className={
          "tiptap ProseMirror relative whitespace-pre-wrap break-words [&_img]:h-auto [&_img]:max-w-full [&:has([data-text-art])]:w-full [&:has([data-text-art])]:[container-type:inline-size]"
        }
        translate={"no"}
        // sanitized: rebuilt through the strict StarterKit allowlist above
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};
