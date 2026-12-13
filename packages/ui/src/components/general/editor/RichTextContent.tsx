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

function sanitizeHref(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed, "https://gamenode.app");
    return SAFE_LINK_PROTOCOLS.has(parsed.protocol) ? trimmed : null;
  } catch {
    return null;
  }
}

function sanitizeNode(node: Node, outDoc: Document): Node | null {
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
  if (!ALLOWED_TAGS.has(tag)) {
    // Unwrap unknown elements while keeping their sanitized children (matches ProseMirror parsing).
    const frag = outDoc.createDocumentFragment();
    for (const child of Array.from(el.childNodes)) {
      const clean = sanitizeNode(child, outDoc);
      if (clean) frag.appendChild(clean);
    }
    return frag;
  }

  const cleanEl = outDoc.createElement(tag);
  if (tag === "a") {
    const safeHref = sanitizeHref(el.getAttribute("href"));
    if (safeHref) {
      cleanEl.setAttribute("href", safeHref);
      cleanEl.setAttribute("target", "_blank");
      cleanEl.setAttribute("rel", "noopener noreferrer nofollow");
    }
  }
  for (const child of Array.from(el.childNodes)) {
    const clean = sanitizeNode(child, outDoc);
    if (clean) cleanEl.appendChild(clean);
  }
  return cleanEl;
}

/**
 * Review or comment HTML reduced to what the StarterKit editors allow, without
 * bundling `@tiptap/core` / ProseMirror (~350 KB raw) on read-only views.
 * Unknown tags are unwrapped, dangerous containers are dropped, and links only
 * keep safe `http:`/`https:`/`mailto:` URLs. Needs a DOM (browser only).
 */
export function renderRichTextHtml(content: string): string {
  if (!content || typeof DOMParser === "undefined") return "";
  try {
    const parsed = new DOMParser().parseFromString(content, "text/html");
    const outDoc = document.implementation.createHTMLDocument("");
    const container = outDoc.createElement("div");
    for (const child of Array.from(parsed.body.childNodes)) {
      const clean = sanitizeNode(child, outDoc);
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
}

/**
 * Read-only review/comment text with the same markup as Tiptap's `EditorContent`.
 *
 * The server render and hydration leave it empty, as `immediatelyRender: false` did.
 */
export const RichTextContent = ({
  content,
  ...others
}: RichTextContentProps) => {
  const isClient = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const html = isClient && content ? renderRichTextHtml(content) : "";

  return (
    <div {...others}>
      <div
        // Tiptap injects `.ProseMirror` base styles only once an editor exists.
        className={
          "tiptap ProseMirror relative whitespace-pre-wrap break-words"
        }
        translate={"no"}
        // sanitized: rebuilt through the strict StarterKit allowlist above
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};
