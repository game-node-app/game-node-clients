import { type ComponentPropsWithoutRef, useSyncExternalStore } from "react";
import {
  createDocument,
  getHTMLFromFragment,
  getSchema,
  type Extensions,
} from "@tiptap/core";
import type { Schema } from "@tiptap/pm/model";
import { StarterKit } from "@tiptap/starter-kit";

// Review and comment editors are StarterKit plus Placeholder, which adds no nodes or marks.
const DEFAULT_EXTENSIONS: Extensions = [StarterKit];

const schemaCache = new WeakMap<Extensions, Schema>();

const getCachedSchema = (extensions: Extensions): Schema => {
  let schema = schemaCache.get(extensions);
  if (!schema) {
    schema = getSchema(extensions);
    schemaCache.set(extensions, schema);
  }
  return schema;
};

/**
 * Review or comment HTML reduced to what the editors' schema allows, as the read-only editor
 * would render it: unknown tags and attributes are dropped and links keep the Link extension's
 * URL check. Needs a DOM (browser only).
 *
 * Pass the editors' extensions when the content has markup StarterKit does not have, such as
 * post images. Keep the array stable: the schema is cached per array reference.
 */
export function renderRichTextHtml(
  content: string,
  extensions: Extensions = DEFAULT_EXTENSIONS,
): string {
  try {
    const schema = getCachedSchema(extensions);
    return getHTMLFromFragment(createDocument(content, schema).content, schema);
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
 * A non-editable `useEditor` per card created a whole editor (schema, plugins, view) for each
 * one: trending reviews alone cost ~400 ms at app start on a mid-range phone. This parses the
 * content once through the same schema instead. The server render and hydration leave it empty,
 * as `immediatelyRender: false` did.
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
        // sanitized: rebuilt from the editor schema above
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};
