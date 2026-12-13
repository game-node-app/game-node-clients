import { type ComponentPropsWithoutRef, useSyncExternalStore } from "react";
import type { Extensions } from "@tiptap/core";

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

function hasImageExtension(extensions?: Extensions): boolean {
  if (!extensions) return false;
  return extensions.some((ext) => {
    const name = (ext as { name?: unknown } | null)?.name;
    return name === "image";
  });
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
 * keep safe `http:`/`https:`/`mailto:` URLs. Pass `extensions` (e.g.
 * `POST_EDITOR_EXTENSIONS`) to allow post `<img>` nodes. Needs a DOM (browser only).
 */
export function renderRichTextHtml(
  content: string,
  extensions?: Extensions,
): string {
  if (!content || typeof DOMParser === "undefined") return "";
  try {
    const allowImages = hasImageExtension(extensions);
    const parsed = new DOMParser().parseFromString(content, "text/html");
    const outDoc = document.implementation.createHTMLDocument("");
    const container = outDoc.createElement("div");
    for (const child of Array.from(parsed.body.childNodes)) {
      const clean = sanitizeNode(child, outDoc, allowImages);
      if (clean) container.appendChild(clean);
    }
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
  /**
   * Extensions that define the allowed markup. Defaults to StarterKit (reviews and comments).
   */
  extensions?: Extensions;
}

/**
 * Read-only review/comment text with the same markup as Tiptap's `EditorContent`.
 *
 * The server render and hydration leave it empty, as `immediatelyRender: false` did.
 */
export const RichTextContent = ({
  content,
  extensions,
  ...others
}: RichTextContentProps) => {
  const isClient = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const html =
    isClient && content ? renderRichTextHtml(content, extensions) : "";

  return (
    <div {...others}>
      <div
        // Tiptap injects `.ProseMirror` base styles only once an editor exists.
        // These utilities come after the `@layer tailwind` block that holds
        // `.tiptap * { all: revert }`, so they still constrain post images.
        className={
          "tiptap ProseMirror relative whitespace-pre-wrap break-words [&_img]:h-auto [&_img]:max-w-full"
        }
        translate={"no"}
        // sanitized: rebuilt through the strict StarterKit allowlist above
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};
